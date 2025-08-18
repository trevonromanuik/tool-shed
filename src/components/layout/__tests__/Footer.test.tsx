import { render, screen } from '@testing-library/react'
import Footer from '../Footer'

describe('Footer', () => {
  it('renders the Tool Shed branding', () => {
    render(<Footer />)

    expect(screen.getByText('Tool Shed')).toBeInTheDocument()
    expect(screen.getByText('T')).toBeInTheDocument()
  })

  it('renders the company description', () => {
    render(<Footer />)

    expect(
      screen.getByText(/Building stronger communities through tool sharing/)
    ).toBeInTheDocument()
  })

  it('renders Quick Links section', () => {
    render(<Footer />)

    expect(screen.getByText('Quick Links')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse tools/i })).toHaveAttribute(
      'href',
      '/browse'
    )
    expect(screen.getByRole('link', { name: /categories/i })).toHaveAttribute(
      'href',
      '/categories'
    )
    expect(
      screen.getByRole('link', { name: /tool requests/i })
    ).toHaveAttribute('href', '/requests')
    expect(screen.getByRole('link', { name: /add a tool/i })).toHaveAttribute(
      'href',
      '/tools/add'
    )
  })

  it('renders Support section', () => {
    render(<Footer />)

    expect(screen.getByText('Support')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /help center/i })).toHaveAttribute(
      'href',
      '/help'
    )
    expect(
      screen.getByRole('link', { name: /safety guidelines/i })
    ).toHaveAttribute('href', '/safety')
    expect(
      screen.getByRole('link', { name: /community rules/i })
    ).toHaveAttribute('href', '/community')
    expect(screen.getByRole('link', { name: /contact us/i })).toHaveAttribute(
      'href',
      '/contact'
    )
  })

  it('renders social media links', () => {
    render(<Footer />)

    const socialLinks = screen
      .getAllByRole('link')
      .filter(
        link =>
          link.getAttribute('aria-label') &&
          ['Facebook', 'Twitter', 'Instagram'].includes(
            link.getAttribute('aria-label') || ''
          )
      )

    expect(socialLinks).toHaveLength(3)
  })

  it('renders copyright notice', () => {
    render(<Footer />)

    expect(
      screen.getByText(/© 2024 Tool Shed. All rights reserved./)
    ).toBeInTheDocument()
  })

  it('renders legal links', () => {
    render(<Footer />)

    expect(
      screen.getByRole('link', { name: /privacy policy/i })
    ).toHaveAttribute('href', '/privacy')
    expect(
      screen.getByRole('link', { name: /terms of service/i })
    ).toHaveAttribute('href', '/terms')
    expect(
      screen.getByRole('link', { name: /cookie policy/i })
    ).toHaveAttribute('href', '/cookies')
  })
})
