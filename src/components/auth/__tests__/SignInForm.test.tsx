import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import SignInForm from '../SignInForm'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}))

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  signIn: jest.fn(),
  getSession: jest.fn(),
}))

const mockPush = jest.fn()
const mockRefresh = jest.fn()
const mockRouter = useRouter as jest.MockedFunction<typeof useRouter>
const mockSearchParams = useSearchParams as jest.MockedFunction<
  typeof useSearchParams
>
const mockSignIn = signIn as jest.MockedFunction<typeof signIn>

describe('SignInForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockRouter.mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: mockRefresh,
    })
    mockSearchParams.mockReturnValue({
      get: jest.fn().mockReturnValue(null),
      append: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      sort: jest.fn(),
      entries: jest.fn(),
      forEach: jest.fn(),
      getAll: jest.fn(),
      has: jest.fn(),
      keys: jest.fn(),
      values: jest.fn(),
      toString: jest.fn(),
      size: 0,
    } as unknown as ReturnType<typeof useSearchParams>)
  })

  it('renders sign in form with all fields', () => {
    render(<SignInForm />)

    expect(screen.getByText('Welcome Back')).toBeInTheDocument()
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/remember me/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByText(/forgot password/i)).toBeInTheDocument()
  })

  it('validates required fields on form submission', async () => {
    render(<SignInForm />)

    const submitButton = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Password is required')).toBeInTheDocument()
    })
  })

  it('allows user to fill in form fields', () => {
    render(<SignInForm />)

    // Test that form fields can be filled
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'john@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    })

    // Verify values are set
    expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument()
    expect(screen.getByDisplayValue('password123')).toBeInTheDocument()
  })

  it('submits form with valid credentials', async () => {
    mockSignIn.mockResolvedValueOnce({
      ok: true,
      error: null,
      status: 200,
      url: '/dashboard',
    })

    render(<SignInForm />)

    // Fill in form
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'john@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    })

    const submitButton = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('credentials', {
        email: 'john@example.com',
        password: 'password123',
        redirect: false,
      })
    })

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('handles sign in errors', async () => {
    mockSignIn.mockResolvedValueOnce({
      ok: false,
      error: 'CredentialsSignin',
      status: 401,
      url: null,
    })

    render(<SignInForm />)

    // Fill in form
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'john@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpassword' },
    })

    const submitButton = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
    })
  })

  it('displays success message from URL params', () => {
    mockSearchParams.mockReturnValue({
      get: jest.fn().mockImplementation(key => {
        if (key === 'message') return 'Registration successful! Please sign in.'
        return null
      }),
      append: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      sort: jest.fn(),
      entries: jest.fn(),
      forEach: jest.fn(),
      getAll: jest.fn(),
      has: jest.fn(),
      keys: jest.fn(),
      values: jest.fn(),
      toString: jest.fn(),
      size: 0,
    } as unknown as ReturnType<typeof useSearchParams>)

    render(<SignInForm />)

    expect(
      screen.getByText('Registration successful! Please sign in.')
    ).toBeInTheDocument()
  })

  it('displays error message from URL params', () => {
    mockSearchParams.mockReturnValue({
      get: jest.fn().mockImplementation(key => {
        if (key === 'error') return 'CredentialsSignin'
        return null
      }),
      append: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      sort: jest.fn(),
      entries: jest.fn(),
      forEach: jest.fn(),
      getAll: jest.fn(),
      has: jest.fn(),
      keys: jest.fn(),
      values: jest.fn(),
      toString: jest.fn(),
      size: 0,
    } as unknown as ReturnType<typeof useSearchParams>)

    render(<SignInForm />)

    expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
  })

  it('handles social sign in', async () => {
    mockSignIn.mockResolvedValueOnce({
      ok: true,
      error: null,
      status: 200,
      url: '/dashboard',
    })

    render(<SignInForm />)

    const googleButton = screen.getByRole('button', { name: /google/i })
    fireEvent.click(googleButton)

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('google', {
        callbackUrl: '/dashboard',
      })
    })
  })

  it('redirects to callback URL after successful sign in', async () => {
    mockSignIn.mockResolvedValueOnce({
      ok: true,
      error: null,
      status: 200,
      url: '/dashboard',
    })
    mockSearchParams.mockReturnValue({
      get: jest.fn().mockImplementation(key => {
        if (key === 'callbackUrl') return '/profile'
        return null
      }),
      append: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      sort: jest.fn(),
      entries: jest.fn(),
      forEach: jest.fn(),
      getAll: jest.fn(),
      has: jest.fn(),
      keys: jest.fn(),
      values: jest.fn(),
      toString: jest.fn(),
      size: 0,
    } as unknown as ReturnType<typeof useSearchParams>)

    render(<SignInForm />)

    // Fill in form
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'john@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    })

    const submitButton = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/profile')
    })
  })

  it('clears errors when user starts typing', async () => {
    render(<SignInForm />)

    // Trigger validation error
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument()
    })

    // Start typing in email field
    const emailInput = screen.getByLabelText(/email address/i)
    fireEvent.change(emailInput, { target: { value: 'j' } })

    // Error should be cleared
    expect(screen.queryByText('Email is required')).not.toBeInTheDocument()
  })
})
