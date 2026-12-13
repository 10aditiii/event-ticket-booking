import { screen, within } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { rockNight, soldOutMusical } from '../test/fixtures';
import { logInAs, stubEvents } from '../test/session';
import { eventsApi } from '../api/endpoints';
import { ApiError } from '../api/client';

vi.mock('../api/endpoints');

beforeEach(() => {
  localStorage.clear();
  logInAs();
});

function card(name: string) {
  return screen.getByRole('article', { name });
}

describe('Events page', () => {
  it('shows each upcoming event with its venue, price and seats left', async () => {
    stubEvents([rockNight, soldOutMusical]);
    renderApp('/events');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    expect(rock).toHaveTextContent('Arena Mumbai');
    expect(rock).toHaveTextContent('₹1,499.00');
    expect(rock).toHaveTextContent('120 seats left');
    expect(within(rock).getByRole('button', { name: /book/i })).toBeEnabled();
    expect(eventsApi.list).toHaveBeenCalledWith('stored-jwt');
  });

  it('marks sold-out events and does not let them be booked', async () => {
    stubEvents([soldOutMusical]);
    renderApp('/events');

    const musical = await screen.findByRole('article', { name: 'Broadway Musical' });
    expect(musical).toHaveTextContent('Sold out');
    expect(within(musical).getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('does not let events that have already started be booked', async () => {
    // The list only holds upcoming events, but one can start while the page is open.
    const startedEvent = { ...rockNight, id: 3, name: 'Early Show', startsAt: '2020-01-01T10:00:00.000Z' };
    stubEvents([startedEvent]);
    renderApp('/events');

    const card = await screen.findByRole('article', { name: 'Early Show' });
    expect(card).toHaveTextContent('Already started');
    expect(within(card).getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('says so when there are no upcoming events', async () => {
    stubEvents([]);
    renderApp('/events');

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows an error if the events cannot be loaded', async () => {
    vi.mocked(eventsApi.list).mockRejectedValue(new ApiError(0, 'Could not reach the server.'));
    renderApp('/events');

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
  });

  it('searches with the filled-in filters, sending dates as whole local days', async () => {
    stubEvents([rockNight, soldOutMusical]);
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [rockNight] });
    const { user } = renderApp('/events');
    await screen.findByRole('article', { name: 'Broadway Musical' });

    await user.type(screen.getByLabelText(/^name/i), 'rock');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/from date/i), '2030-06-01');
    await user.type(screen.getByLabelText(/to date/i), '2030-06-30');
    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '2000');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByText(/1 event found/i)).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Broadway Musical' })).toBeNull();
    expect(card('Rock Night')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith('stored-jwt', {
      name: 'rock',
      category: 'concert',
      from: new Date(2030, 5, 1).toISOString(),
      to: new Date(2030, 5, 30, 23, 59, 59, 999).toISOString(),
      minPrice: '500',
      maxPrice: '2000',
    });
  });

  it('leaves out filters that were not filled in', async () => {
    stubEvents([rockNight]);
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [] });
    const { user } = renderApp('/events');
    await screen.findByRole('article', { name: 'Rock Night' });

    await user.type(screen.getByLabelText(/venue/i), 'arena');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith('stored-jwt', { venue: 'arena' });
  });

  it('shows search errors such as an invalid range', async () => {
    stubEvents([rockNight]);
    vi.mocked(eventsApi.search).mockRejectedValue(
      new ApiError(400, 'Validation failed', [
        { field: 'maxPrice', message: 'maxPrice must not be less than minPrice' },
      ]),
    );
    const { user } = renderApp('/events');
    await screen.findByRole('article', { name: 'Rock Night' });

    await user.type(screen.getByLabelText(/min price/i), '900');
    await user.type(screen.getByLabelText(/max price/i), '100');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('maxPrice must not be less than minPrice');
  });

  it('clears the filters and shows all upcoming events again', async () => {
    stubEvents([rockNight, soldOutMusical]);
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [rockNight] });
    const { user } = renderApp('/events');
    await screen.findByRole('article', { name: 'Broadway Musical' });
    await user.type(screen.getByLabelText(/^name/i), 'rock');
    await user.click(screen.getByRole('button', { name: /search/i }));
    await screen.findByText(/1 event found/i);

    await user.click(screen.getByRole('button', { name: /clear/i }));

    expect(await screen.findByRole('article', { name: 'Broadway Musical' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^name/i)).toHaveValue('');
  });
});
