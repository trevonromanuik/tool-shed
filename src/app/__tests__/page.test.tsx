import { render, screen } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import Home from '../page'

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signOut: jest.fn(),
}))

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>

describe('Home Page', () => {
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

  it('renders the hero section with main heading', () => {
    render(<Home />)

    expect(screen.getByText('Share Tools,')).toBeInTheDocument()
    expect(screen.getByText('Build Community')).toBeInTheDocument()
  })

  it('renders the hero description', () => {
    render(<Home />)

    expect(
      screen.getByText(/Borrow what you need, lend what you have/)
    ).toBeInTheDocument()
  })

  it('renders call-to-action buttons in hero section', () => {
    render(<Home />)

    const browseButton = screen.getByRole('link', { name: /browse tools/i })
    expect(browseButton).toHaveAttribute('href', '/browse')

    const addToolButton = screen.getByRole('link', { name: /add your tools/i })
    expect(addToolButton).toHaveAttribute('href', '/tools/add')
  })

  it('renders the "How Tool Shed Works" section', () => {
    render(<Home />)

    expect(screen.getByText('How Tool Shed Works')).toBeInTheDocument()
    expect(
      screen.getByText(/Simple, safe, and sustainable tool sharing/)
    ).toBeInTheDocument()
  })

  it('renders the three feature steps', () => {
    render(<Home />)

    expect(screen.getByText('Find Tools')).toBeInTheDocument()
    expect(screen.getByText('Connect')).toBeInTheDocument()
    expect(screen.getByText('Share')).toBeInTheDocument()

    expect(
      screen.getByText(/Search for tools in your neighborhood/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Message tool owners to arrange pickup/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Borrow responsibly, return on time/)
    ).toBeInTheDocument()
  })

  it('renders the final CTA section', () => {
    render(<Home />)

    expect(screen.getByText('Ready to Get Started?')).toBeInTheDocument()
    expect(screen.getByText(/Join thousands of neighbors/)).toBeInTheDocument()

    const joinButton = screen.getByRole('link', {
      name: /join tool shed today/i,
    })
    expect(joinButton).toHaveAttribute('href', '/auth/register')
  })

  it('has proper semantic structure', () => {
    render(<Home />)

    // Check that sections are properly structured
    const sections = screen
      .getAllByRole('generic')
      .filter(el => el.tagName === 'SECTION')
    expect(sections.length).toBeGreaterThan(0)
  })
})
