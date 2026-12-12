const bookingService = require('../../src/services/bookingService');

describe('Booking Service (Unit)', () => {
  describe('validateQuantity', () => {
    test('accepts positive whole numbers', () => {
      expect(bookingService.validateQuantity(1)).toBe(1);
      expect(bookingService.validateQuantity(5)).toBe(5);
    });

    test('rejects missing, zero, negative, or decimal quantities', () => {
      expect(() => bookingService.validateQuantity(undefined)).toThrow();
      expect(() => bookingService.validateQuantity(null)).toThrow();
      expect(() => bookingService.validateQuantity(0)).toThrow();
      expect(() => bookingService.validateQuantity(-2)).toThrow();
      expect(() => bookingService.validateQuantity(1.5)).toThrow();
      expect(() => bookingService.validateQuantity('2')).toThrow();
    });
  });

  describe('calculateTotalPrice', () => {
    test('calculates total price from ticketPrice and quantity', () => {
      expect(bookingService.calculateTotalPrice(50, 3)).toBe(150);
      expect(bookingService.calculateTotalPrice(0, 4)).toBe(0);
      expect(bookingService.calculateTotalPrice(19.99, 2)).toBe(39.98);
    });
  });
});
