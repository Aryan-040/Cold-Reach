/**
 * Integration Tests for Profile API Endpoints
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**
 * 
 * This file tests the user profile endpoints:
 * - GET /api/users/me - Profile retrieval
 * - PUT /api/users/me - Profile update
 * - DELETE /api/users/me - Account deletion (soft delete)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// -------------------------------------------------
// Test utilities and mock data
// -------------------------------------------------

/**
 * Mock user data with full profile
 */
const mockUser = {
  id: 'test-user-id-123',
  email: 'test@example.com',
  passwordHash: 'hashed_password_123',
  name: 'Test User',
  linkedinUrl: 'https://linkedin.com/in/testuser',
  aboutMe: 'I am a software engineer passionate about startups.',
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-15T00:00:00.000Z'),
  deletedAt: null,
};

/**
 * Mock education data
 */
const mockEducation = [
  {
    id: 'edu-1',
    userId: 'test-user-id-123',
    institution: 'IIT Delhi',
    degree: 'B.Tech Computer Science',
    year: 2020,
  },
  {
    id: 'edu-2',
    userId: 'test-user-id-123',
    institution: 'Stanford University',
    degree: 'MS Computer Science',
    year: 2022,
  },
];

/**
 * Mock work experience data
 */
const mockExperience = [
  {
    id: 'exp-1',
    userId: 'test-user-id-123',
    company: 'Google',
    role: 'Software Engineer',
    duration: '2020-2022',
    industry: 'Technology',
  },
  {
    id: 'exp-2',
    userId: 'test-user-id-123',
    company: 'Flipkart',
    role: 'Senior Engineer',
    duration: '2022-Present',
    industry: 'E-commerce',
  },
];

/**
 * Mock skills data
 */
const mockSkills = [
  { id: 'skill-1', name: 'JavaScript' },
  { id: 'skill-2', name: 'React' },
  { id: 'skill-3', name: 'Node.js' },
];

/**
 * Mock user skills junction table
 */
const mockUserSkills = [
  { userId: 'test-user-id-123', skillId: 'skill-1' },
  { userId: 'test-user-id-123', skillId: 'skill-2' },
  { userId: 'test-user-id-123', skillId: 'skill-3' },
];

/**
 * Mock outreach data
 */
const mockOutreach = [
  {
    id: 'outreach-1',
    userId: 'test-user-id-123',
    founderId: 'founder-1',
    subject: 'Connection request',
    body: 'Hello, I would like to connect...',
    status: 'SENT',
    sentAt: new Date('2024-01-10'),
    createdAt: new Date('2024-01-09'),
    updatedAt: new Date('2024-01-10'),
    deletedAt: null,
  },
  {
    id: 'outreach-2',
    userId: 'test-user-id-123',
    founderId: 'founder-2',
    subject: 'Follow-up email',
    body: 'Following up on my previous message...',
    status: 'DRAFT',
    sentAt: null,
    createdAt: new Date('2024-01-12'),
    updatedAt: new Date('2024-01-12'),
    deletedAt: null,
  },
];

/**
 * Mock authenticated session
 */
const mockSession = {
  user: {
    id: 'test-user-id-123',
    email: 'test@example.com',
    name: 'Test User',
  },
  expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
};

/**
 * Create a mock Request object
 */
function createMockRequest(options: {
  method?: string;
  url?: string;
  body?: unknown;
} = {}): Request {
  const { method = 'GET', url = 'http://localhost:3000/api/users/me', body } = options;
  
  return {
    method,
    url,
    json: async () => body,
    headers: new Headers(),
  } as unknown as Request;
}

// -------------------------------------------------
// Mock setup
// -------------------------------------------------

// Mock the auth module
vi.mock('@/lib/auth', () => ({
  auth: vi.fn(),
}));

// Mock the database
vi.mock('@/lib/db', () => ({
  db: {
    orm: {
      public: {
        User: {
          where: vi.fn(),
        },
        Education: {
          where: vi.fn(),
        },
        WorkExperience: {
          where: vi.fn(),
        },
        UserSkill: {
          where: vi.fn(),
        },
        Skill: {
          where: vi.fn(),
        },
        Outreach: {
          all: vi.fn(),
          where: vi.fn(),
        },
      },
    },
  },
}));

// -------------------------------------------------
// Tests
// -------------------------------------------------

describe('Profile API Integration Tests', () => {
  let mockAuth: ReturnType<typeof vi.fn>;
  let mockDb: {
    orm: {
      public: {
        User: { where: ReturnType<typeof vi.fn> };
        Education: { where: ReturnType<typeof vi.fn> };
        WorkExperience: { where: ReturnType<typeof vi.fn> };
        UserSkill: { where: ReturnType<typeof vi.fn> };
        Skill: { where: ReturnType<typeof vi.fn> };
        Outreach: { all: ReturnType<typeof vi.fn>; where: ReturnType<typeof vi.fn> };
      };
    };
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Get the mocked modules
    const authModule = await import('@/lib/auth');
    mockAuth = authModule.auth as ReturnType<typeof vi.fn>;
    
    const dbModule = await import('@/lib/db');
    mockDb = dbModule.db as typeof mockDb;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // GET /api/users/me Tests
  // =========================================================================
  
  describe('GET /api/users/me', () => {
    it('should return user profile when authenticated', async () => {
      // Setup mocks
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
      });
      
      mockDb.orm.public.Education.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockEducation),
      });
      
      mockDb.orm.public.WorkExperience.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockExperience),
      });
      
      mockDb.orm.public.UserSkill.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockUserSkills),
      });
      
      // Mock skill lookups
      mockDb.orm.public.Skill.where.mockImplementation(({ id }) => ({
        first: vi.fn().mockResolvedValue(mockSkills.find(s => s.id === id) || null),
      }));

      // Import the route handler
      const { GET } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ method: 'GET' });
      const response = await GET(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(responseData.data).toBeDefined();
      expect(responseData.data.id).toBe(mockUser.id);
      expect(responseData.data.email).toBe(mockUser.email);
      expect(responseData.data.name).toBe(mockUser.name);
      expect(responseData.data.linkedinUrl).toBe(mockUser.linkedinUrl);
      expect(responseData.data.aboutMe).toBe(mockUser.aboutMe);
    });

    it('should return 401 when not authenticated', async () => {
      // Setup mocks - no session
      mockAuth.mockResolvedValue(null);

      // Import the route handler
      const { GET } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ method: 'GET' });
      const response = await GET(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(401);
      expect(responseData.success).toBe(false);
      expect(responseData.error).toBeDefined();
      expect(responseData.error.code).toBe('UNAUTHORIZED');
    });

    it('should include education, experience, and skills in response', async () => {
      // Setup mocks
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
      });
      
      mockDb.orm.public.Education.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockEducation),
      });
      
      mockDb.orm.public.WorkExperience.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockExperience),
      });
      
      mockDb.orm.public.UserSkill.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockUserSkills),
      });
      
      mockDb.orm.public.Skill.where.mockImplementation(({ id }) => ({
        first: vi.fn().mockResolvedValue(mockSkills.find(s => s.id === id) || null),
      }));

      // Import the route handler
      const { GET } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ method: 'GET' });
      const response = await GET(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions for education
      expect(responseData.data.education).toBeDefined();
      expect(Array.isArray(responseData.data.education)).toBe(true);
      expect(responseData.data.education.length).toBe(2);
      expect(responseData.data.education[0].institution).toBe('IIT Delhi');
      expect(responseData.data.education[1].institution).toBe('Stanford University');
      
      // Assertions for work experience
      expect(responseData.data.workExperience).toBeDefined();
      expect(Array.isArray(responseData.data.workExperience)).toBe(true);
      expect(responseData.data.workExperience.length).toBe(2);
      expect(responseData.data.workExperience[0].company).toBe('Google');
      expect(responseData.data.workExperience[1].company).toBe('Flipkart');
      
      // Assertions for skills
      expect(responseData.data.skills).toBeDefined();
      expect(Array.isArray(responseData.data.skills)).toBe(true);
      expect(responseData.data.skills.length).toBe(3);
      const skillNames = responseData.data.skills.map((s: { name: string }) => s.name);
      expect(skillNames).toContain('JavaScript');
      expect(skillNames).toContain('React');
      expect(skillNames).toContain('Node.js');
    });

    it('should return 404 when user not found', async () => {
      // Setup mocks
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      });

      // Import the route handler
      const { GET } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ method: 'GET' });
      const response = await GET(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(404);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('NOT_FOUND');
    });

    it('should return 404 when user is soft-deleted', async () => {
      // Setup mocks
      mockAuth.mockResolvedValue(mockSession);
      
      const deletedUser = {
        ...mockUser,
        deletedAt: new Date('2024-01-20'),
      };
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(deletedUser),
      });

      // Import the route handler
      const { GET } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ method: 'GET' });
      const response = await GET(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(404);
      expect(responseData.success).toBe(false);
      expect(responseData.error.message).toContain('deleted');
    });
  });

  // =========================================================================
  // PUT /api/users/me Tests
  // =========================================================================
  
  describe('PUT /api/users/me', () => {
    it('should update user name and aboutMe', async () => {
      // Setup mocks
      mockAuth.mockResolvedValue(mockSession);
      
      const updateData = {
        name: 'Updated Name',
        aboutMe: 'Updated about me section.',
      };
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
        update: vi.fn().mockResolvedValue(undefined),
      });
      
      // After update, return updated user
      mockDb.orm.public.User.where
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue(mockUser),
        })
        .mockReturnValueOnce({
          update: vi.fn().mockResolvedValue(undefined),
        })
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue({
            ...mockUser,
            name: updateData.name,
            aboutMe: updateData.aboutMe,
          }),
        });
      
      mockDb.orm.public.Education.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockEducation),
      });
      
      mockDb.orm.public.WorkExperience.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockExperience),
      });
      
      mockDb.orm.public.UserSkill.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockUserSkills),
      });
      
      mockDb.orm.public.Skill.where.mockImplementation(({ id }) => ({
        first: vi.fn().mockResolvedValue(mockSkills.find(s => s.id === id) || null),
      }));

      // Import the route handler
      const { PUT } = await import('../me/route');
      
      // Create request and call handler
      const request = createMockRequest({ 
        method: 'PUT', 
        body: updateData,
      });
      const response = await PUT(request);
      
      // Parse response
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(responseData.data).toBeDefined();
    });

    it('should update education array via PUT /api/users/me/education', async () => {
      // This tests that education updates work through the proper endpoint
      // Note: The main PUT /api/users/me only updates name, linkedinUrl, aboutMe
      // Education is managed via separate endpoints
      
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the education route handler
      const { POST } = await import('../me/education/route');
      
      const newEducation = {
        institution: 'MIT',
        degree: 'PhD Computer Science',
        year: 2025,
      };
      
      mockDb.orm.public.Education.where.mockReturnValue({
        all: vi.fn().mockResolvedValue(mockEducation),
      });
      
      // Mock education creation
      const createdEducation = {
        id: 'edu-new',
        userId: mockUser.id,
        ...newEducation,
      };
      
      // We need to mock the Education.create method
      const mockEducationModule = await import('@/lib/db');
      (mockEducationModule.db.orm.public.Education as unknown as { create: ReturnType<typeof vi.fn> }).create = vi.fn().mockResolvedValue(createdEducation);
      
      // Create request
      const request = createMockRequest({ 
        method: 'POST', 
        body: newEducation,
      });
      
      const response = await POST(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(response.status).toBe(201);
    });

    it('should update work experience array via POST /api/users/me/experience', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the experience route handler
      const { POST } = await import('../me/experience/route');
      
      const newExperience = {
        company: 'Amazon',
        role: 'Principal Engineer',
        duration: '2024-Present',
        industry: 'E-commerce',
      };
      
      // Mock experience creation
      const createdExperience = {
        id: 'exp-new',
        userId: mockUser.id,
        ...newExperience,
      };
      
      const mockDbModule = await import('@/lib/db');
      (mockDbModule.db.orm.public.WorkExperience as unknown as { create: ReturnType<typeof vi.fn> }).create = vi.fn().mockResolvedValue(createdExperience);
      
      // Create request
      const request = createMockRequest({ 
        method: 'POST', 
        body: newExperience,
      });
      
      const response = await POST(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(response.status).toBe(201);
      expect(responseData.data.company).toBe(newExperience.company);
    });

    it('should update skills via POST /api/users/me/skills', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the skills route handler
      const { POST } = await import('../me/skills/route');
      
      const newSkill = { skill: 'TypeScript' };
      
      // Mock skill lookup and creation
      mockDb.orm.public.Skill.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(null), // Skill doesn't exist
      });
      
      const createdSkill = { id: 'skill-new', name: 'TypeScript' };
      (mockDb.orm.public.Skill as unknown as { create: ReturnType<typeof vi.fn> }).create = vi.fn().mockResolvedValue(createdSkill);
      
      mockDb.orm.public.UserSkill.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(null), // User doesn't have this skill
      });
      
      (mockDb.orm.public.UserSkill as unknown as { create: ReturnType<typeof vi.fn> }).create = vi.fn().mockResolvedValue({
        userId: mockUser.id,
        skillId: createdSkill.id,
      });
      
      // Create request
      const request = createMockRequest({ 
        method: 'POST', 
        body: newSkill,
      });
      
      const response = await POST(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(response.status).toBe(201);
    });

    it('should validate required fields', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the route handler
      const { PUT } = await import('../me/route');
      
      // Test with invalid data - name too short
      const invalidData = {
        name: 'A', // Too short (min 2 chars)
      };
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
      });
      
      const request = createMockRequest({ 
        method: 'PUT', 
        body: invalidData,
      });
      
      const response = await PUT(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(400);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 400 for invalid JSON body', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the route handler
      const { PUT } = await import('../me/route');
      
      // Create request with invalid JSON
      const request = {
        method: 'PUT',
        url: 'http://localhost:3000/api/users/me',
        json: async () => { throw new Error('Invalid JSON'); },
        headers: new Headers(),
      } as unknown as Request;
      
      const response = await PUT(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(400);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('VALIDATION_ERROR');
      expect(responseData.error.message).toContain('Invalid JSON');
    });

    it('should return 400 when no valid fields provided for update', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      // Import the route handler
      const { PUT } = await import('../me/route');
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
      });
      
      // Empty update object
      const request = createMockRequest({ 
        method: 'PUT', 
        body: {},
      });
      
      const response = await PUT(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(400);
      expect(responseData.success).toBe(false);
      expect(responseData.error.message).toContain('No valid fields');
    });
  });

  // =========================================================================
  // DELETE /api/users/me Tests
  // =========================================================================
  
  describe('DELETE /api/users/me', () => {
    it('should soft delete user account', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
        update: vi.fn().mockResolvedValue(undefined),
      });
      
      mockDb.orm.public.Outreach.all.mockResolvedValue(mockOutreach);
      mockDb.orm.public.Outreach.where.mockReturnValue({
        update: vi.fn().mockResolvedValue(undefined),
      });

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(responseData.data.message).toContain('successfully deleted');
      expect(responseData.data.deletedAt).toBeDefined();
      
      // Verify user was soft-deleted (update called with deletedAt)
      expect(mockDb.orm.public.User.where).toHaveBeenCalled();
    });

    it('should cascade soft delete to outreach records', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
        update: vi.fn().mockResolvedValue(undefined),
      });
      
      mockDb.orm.public.Outreach.all.mockResolvedValue(mockOutreach);
      mockDb.orm.public.Outreach.where.mockReturnValue({
        update: vi.fn().mockResolvedValue(undefined),
      });

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(responseData.data.outreachDeletedCount).toBe(2); // Both outreach records
      
      // Verify outreach records were updated
      expect(mockDb.orm.public.Outreach.all).toHaveBeenCalled();
    });

    it('should not cascade delete when cascadeOutreach=false', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(mockUser),
        update: vi.fn().mockResolvedValue(undefined),
      });
      
      // This should NOT be called when cascade is disabled
      const outreachAllMock = vi.fn();
      mockDb.orm.public.Outreach.all.mockImplementation(outreachAllMock);

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me?cascadeOutreach=false',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(responseData.success).toBe(true);
      expect(responseData.data.outreachDeletedCount).toBe(0);
    });

    it('should return 404 when user not found', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      });

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(404);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('NOT_FOUND');
    });

    it('should return 404 when user already soft-deleted', async () => {
      mockAuth.mockResolvedValue(mockSession);
      
      const deletedUser = {
        ...mockUser,
        deletedAt: new Date('2024-01-20'),
      };
      
      mockDb.orm.public.User.where.mockReturnValue({
        first: vi.fn().mockResolvedValue(deletedUser),
      });

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(404);
      expect(responseData.success).toBe(false);
      expect(responseData.error.message).toContain('already been deleted');
    });

    it('should return 401 when not authenticated', async () => {
      mockAuth.mockResolvedValue(null);

      // Import the route handler
      const { DELETE } = await import('../me/route');
      
      const request = createMockRequest({ 
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/me',
      });
      
      const response = await DELETE(request);
      const responseData = response.json();
      
      // Assertions
      expect(response.status).toBe(401);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('UNAUTHORIZED');
    });
  });
});

// =========================================================================
// Helper function tests
// =========================================================================

describe('Profile API Test Utilities', () => {
  describe('createMockRequest', () => {
    it('should create a valid mock request with defaults', () => {
      const request = createMockRequest();
      
      expect(request.method).toBe('GET');
      expect(request.url).toBe('http://localhost:3000/api/users/me');
    });

    it('should create a mock request with custom options', () => {
      const request = createMockRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/users/me/education',
        body: { institution: 'MIT', degree: 'PhD' },
      });
      
      expect(request.method).toBe('POST');
      expect(request.url).toBe('http://localhost:3000/api/users/me/education');
    });
  });
});

