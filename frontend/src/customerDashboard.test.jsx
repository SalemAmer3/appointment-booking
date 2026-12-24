import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import CustomerDashboard from './customerDashboard'

describe('CustomerDashboard', () => {
  it('displays the customer dashboard content', () => {
    render(<CustomerDashboard />)

    expect(
      screen.getByText('Welcome Back!')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: 'My Appointments' })
    ).toBeInTheDocument()

    expect(
      screen.getByText('No Appointments Yet')
    ).toBeInTheDocument()
  })
})