import type { Role, User } from '@/types'
import { ApiError, http } from './http'

type MockUser = User & { password: string }

export interface RegisterInput {
  email: string
  name: string
  studentId: string
  password: string
}

export interface NewStaffInput {
  email: string
  name: string
  password: string
}

const strip = ({ password: _password, ...user }: MockUser): User => user

async function emailInUse(email: string): Promise<boolean> {
  const matches = await http.get<MockUser[]>(`/users?email=${encodeURIComponent(email)}`)
  return matches.length > 0
}

async function createUser(data: Omit<MockUser, 'id'>): Promise<User> {
  if (await emailInUse(data.email)) throw new ApiError('Email already in use', 409)
  return strip(await http.post<MockUser>('/users', data))
}

export const authService = {
  /**
   * Mock login: looks the user up by email and compares the plain password.
   * The NestJS backend will replace this with POST /auth/login returning a JWT.
   */
  async login(email: string, password: string): Promise<User> {
    const matches = await http.get<MockUser[]>(`/users?email=${encodeURIComponent(email)}`)
    const found = matches[0]
    if (!found || found.password !== password) {
      throw new ApiError('Wrong email or password', 401)
    }
    if (!found.isActive) throw new ApiError('This account is deactivated', 403)
    return strip(found)
  },

  /** Mock register (FR2). Always creates a STUDENT. Later: POST /auth/register. */
  register: (data: RegisterInput) => createUser({ ...data, role: 'STUDENT', isActive: true }),

  listUsers: async (): Promise<User[]> => {
    const users = await http.get<MockUser[]>('/users')
    return users.map(strip)
  },

  /** Admin creates a lab staff account (FR12). Later: POST /users. */
  createStaff: (data: NewStaffInput) =>
    createUser({ ...data, studentId: null, role: 'STAFF', isActive: true }),

  /** Admin changes a role or (de)activates an account (FR12). Later: PATCH /users/:id. */
  updateUser: async (id: string, data: { role?: Role; isActive?: boolean }): Promise<User> =>
    strip(await http.patch<MockUser>(`/users/${encodeURIComponent(id)}`, data)),
}
