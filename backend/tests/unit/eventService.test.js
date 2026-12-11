const { buildEventSearchQuery } = require('../../src/services/eventService');

describe('Event Service (Unit)', () => {
  describe('buildEventSearchQuery', () => {
    test('builds empty query when no filters provided', () => {
      const query = buildEventSearchQuery({});
      expect(query).toEqual({});
    });

    test('builds case-insensitive regex for name and venue', () => {
      const query = buildEventSearchQuery({ name: 'Rock', venue: 'Arena' });
      expect(query.name).toBeInstanceOf(RegExp);
      expect(query.name.test('rock concert')).toBe(true);
      expect(query.venue).toBeInstanceOf(RegExp);
      expect(query.venue.test('grand arena')).toBe(true);
    });

    test('builds category, date range, and price range filters', () => {
      const query = buildEventSearchQuery({
        category: 'Concert',
        startDate: '2027-01-01',
        endDate: '2027-12-31',
        minPrice: '20',
        maxPrice: '100',
      });

      expect(query.category).toBe('Concert');
      expect(query.date.$gte).toEqual(new Date('2027-01-01'));
      expect(query.date.$lte).toEqual(new Date('2027-12-31'));
      expect(query.ticketPrice.$gte).toBe(20);
      expect(query.ticketPrice.$lte).toBe(100);
    });
  });
});
