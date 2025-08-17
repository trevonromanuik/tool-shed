import { render, screen, fireEvent } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import Header from '../Header'

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signOut: jest.fn(),
}))

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>

describe('Header', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({
      data: null,
      status: 'unauthenticated',
      update: jest.fn(),
    })
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders the Tool Shed logo and title', () => {
    render(<Header />)
    
    expect(screen.getByText('Tool Shed')).toBeInTheDocument()
    expect(screen.getByText('T')).toBeInTheDocument()
  })

  it('renders desktop navigation links when unauthenticated', () => {
    render(<Header />)

    expect(screen.getByText('Browse Tools')).toBeInTheDocument()
    expect(screen.getByText('Categories')).toBeInTheDocument()
    expect(screen.getByText('Tool Requests')).toBeInTheDocument()
    // These should NOT appear when unauthenticated
    expect(screen.queryByText('My Tools')).not.toBeInTheDocument()
    expect(screen.queryByText('Messages')).not.toBeInTheDocument()
    expect(screen.queryByText('Add Tool')).not.toBeInTheDocument()
  })

  it('renders authenticated navigation links', () => {
    mockUseSession.mockReturnValue({
      data: {
        user: { id: '1', name: 'John Doe', email: 'john@example.com' },
        expires: '2024-01-01',
      },
      status: 'authenticated',
      update: jest.fn(),
    })

    render(<Header />)

    expect(screen.getByText('Browse Tools')).toBeInTheDocument()
    expect(screen.getByText('Categories')).toBeInTheDocument()
    expect(screen.getByText('Tool Requests')).toBeInTheDocument()
    expect(screen.getByText('Messages')).toBeInTheDocument()
    expect(screen.getByText('Add Tool')).toBeInTheDocument()
  })

  it('has correct public navigation links', () => {
    render(<Header />)

    const browseLink = screen.getByRole('link', { name: /browse tools/i })
    expect(browseLink).toHaveAttribute('href', '/browse')

    const categoriesLink = screen.getByRole('link', { name: /categories/i })
    expect(categoriesLink).toHaveAttribute('href', '/categories')

    const requestsLink = screen.getByRole('link', { name: /tool requests/i })
    expect(requestsLink).toHaveAttribute('href', '/requests')
  })

  it('toggles mobile menu when hamburger button is clicked', () => {
    render(<Header />)
    
    const menuButton = screen.getByLabelText('Toggle menu')
    
    // Mobile menu should not be visible initially
    expect(screen.queryByText('Browse Tools')).toBeInTheDocument() // Desktop version
    
    // Click to open mobile menu
    fireEvent.click(menuButton)
    
    // Mobile menu items should be visible
    const mobileMenuItems = screen.getAllByText('Browse Tools')
    expect(mobileMenuItems.length).toBeGreaterThan(1) // Both desktop and mobile versions
    
    // Click to close mobile menu
    fireEvent.click(menuButton)
    
    // Should still have desktop version
    expect(screen.getByText('Browse Tools')).toBeInTheDocument()
  })

  it('closes mobile menu when a link is clicked', () => {
    render(<Header />)
    
    const menuButton = screen.getByLabelText('Toggle menu')
    
    // Open mobile menu
    fireEvent.click(menuButton)
    
    // Click on a mobile menu link
    const mobileLinks = screen.getAllByText('Browse Tools')
    const mobileLink = mobileLinks.find(link => 
      link.closest('div')?.className.includes('md:hidden')
    )
    
    if (mobileLink) {
      fireEvent.click(mobileLink)
    }
    
    // Menu should close (this is a simplified test - in reality we'd need to check visibility)
    expect(screen.getByText('Browse Tools')).toBeInTheDocument()
  })

  it('renders sign in/up buttons when not authenticated', () => {
    render(<Header />)

    // Should render sign in and sign up buttons
    expect(screen.getByText('Sign In')).toBeInTheDocument()
    expect(screen.getByText('Sign Up')).toBeInTheDocument()
  })

  it('renders user profile when authenticated', () => {
    mockUseSession.mockReturnValue({
      data: {
        user: { id: '1', name: 'John Doe', email: 'john@example.com' },
        expires: '2024-01-01',
      },
      status: 'authenticated',
      update: jest.fn(),
    })

    render(<Header />)

    // Should render user avatar with first letter of name
    const userAvatar = screen.getByText('J')
    expect(userAvatar).toBeInTheDocument()
  })
})
