import { render, screen } from '@testing-library/react'
import ThemeToggle from '../ThemeToggle'

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}
global.localStorage = {
  ...localStorageMock,
  length: 0,
  key: jest.fn(),
} as Storage

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})

describe('ThemeToggle', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    document.documentElement.classList.remove('dark')
  })

  it('renders theme toggle button', () => {
    render(<ThemeToggle />)
    
    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-label')
  })

  it('shows moon icon in light mode by default', () => {
    localStorageMock.getItem.mockReturnValue(null)
    
    render(<ThemeToggle />)
    
    const button = screen.getByLabelText('Switch to dark mode')
    expect(button).toBeInTheDocument()
  })

  it('renders correct icon and aria-label for light mode', () => {
    localStorageMock.getItem.mockReturnValue('light')

    render(<ThemeToggle />)

    // Should show moon icon and have correct aria-label for switching to dark mode
    expect(screen.getByLabelText('Switch to dark mode')).toBeInTheDocument()
  })

  it('renders theme toggle button with correct initial state', async () => {
    // Test that the component renders and has a button
    render(<ThemeToggle />)

    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-label')

    // Should have either light or dark mode aria-label
    const ariaLabel = button.getAttribute('aria-label')
    expect(['Switch to dark mode', 'Switch to light mode']).toContain(ariaLabel)
  })

  it('button is properly configured', () => {
    render(<ThemeToggle />)

    const button = screen.getByRole('button')

    // Verify button is properly set up
    expect(button).toBeEnabled()
    expect(button).toBeVisible()
    expect(button).toHaveAttribute('aria-label')
    expect(button).toHaveClass('p-2', 'rounded-md')

    // Should contain an SVG icon
    const svg = button.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })
})
