const jwt = require('jsonwebtoken');
const { authenticate, authorize } = require('../../src/middleware/authMiddleware');
const User = require('../../src/models/User');

jest.mock('../../src/models/User');

describe('Auth Middleware (Unit)', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    process.env.JWT_SECRET = 'unit_test_secret_key';
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticate', () => {
    test('returns 401 when Authorization header is missing', async () => {
      await authenticate(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/token/i) })
      );
      expect(next).not.toHaveBeenCalled();
    });

    test('returns 401 when token is invalid', async () => {
      req.headers.authorization = 'Bearer invalid.jwt.token';
      await authenticate(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/invalid/i) })
      );
      expect(next).not.toHaveBeenCalled();
    });

    test('returns 401 when token is expired', async () => {
      const expiredToken = jwt.sign(
        { id: '507f1f77bcf86cd799439011', role: 'user' },
        process.env.JWT_SECRET,
        { expiresIn: '-1s' }
      );
      req.headers.authorization = `Bearer ${expiredToken}`;
      await authenticate(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/expired/i) })
      );
      expect(next).not.toHaveBeenCalled();
    });

    test('attaches user to req and calls next for valid token', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
      };
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const validToken = jwt.sign(
        { id: mockUser._id, role: mockUser.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      req.headers.authorization = `Bearer ${validToken}`;

      await authenticate(req, res, next);
      expect(req.user).toEqual(mockUser);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('authorize', () => {
    test('returns 403 when user role is not permitted', () => {
      req.user = { _id: '123', role: 'user' };
      const middleware = authorize('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/forbidden|access denied/i) })
      );
      expect(next).not.toHaveBeenCalled();
    });

    test('calls next when user role is permitted', () => {
      req.user = { _id: '123', role: 'admin' };
      const middleware = authorize('admin');
      middleware(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });
  });
});
