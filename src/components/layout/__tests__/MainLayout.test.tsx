import { render, screen } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import MainLayout from '../MainLayout'

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signOut: jest.fn(),
}))

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>

describe('MainLayout', () => {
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

  it('renders header, main content, and footer', () => {
    render(
      <MainLayout>
        <div data-testid="test-content">Test Content</div>
      </MainLayout>
    )
    
    // Check that header is rendered (by looking for Tool Shed branding)
    expect(screen.getAllByText('Tool Shed')).toHaveLength(2) // Header and Footer
    
    // Check that main content is rendered
    expect(screen.getByTestId('test-content')).toBeInTheDocument()
    expect(screen.getByText('Test Content')).toBeInTheDocument()
    
    // Check that footer is rendered (by looking for copyright)
    expect(screen.getByText(/© 2024 Tool Shed/)).toBeInTheDocument()
  })

  it('has correct layout structure', () => {
    render(
      <MainLayout>
        <div>Content</div>
      </MainLayout>
    )
    
    // Check that the layout has the correct structure
    const layoutContainer = screen.getByText('Content').closest('div')
    expect(layoutContainer?.parentElement?.tagName).toBe('MAIN')
  })

  it('applies correct CSS classes for layout', () => {
    const { container } = render(
      <MainLayout>
        <div>Content</div>
      </MainLayout>
    )
    
    // Check that the root div has the correct classes
    const rootDiv = container.firstChild as HTMLElement
    expect(rootDiv).toHaveClass('min-h-screen', 'flex', 'flex-col')
  })
})
