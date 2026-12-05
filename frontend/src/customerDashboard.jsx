function CustomerDashboard() {
  return (
    <div className="dashboard">

      <aside className="sidebar">
        <h2>Appointment<span>Book</span></h2>

        <nav>
          <a className="active">Dashboard</a>
          <a>Book Appointment</a>
          <a>My Appointments</a>
          <a>Available Services</a>
          <a>My Profile</a>
        </nav>

        <button className="logout">Logout</button>
      </aside>

      <main className="dashboard-content">

        <header className="dashboard-header">
          <div>
            <h1>Welcome Back!</h1>
            <p>Manage your appointments easily.</p>
          </div>

          <div className="user-avatar">C</div>
        </header>

        <section className="stats">

          <div className="stat-card">
            <h3>0</h3>
            <p>Total Appointments</p>
          </div>

          <div className="stat-card">
            <h3>0</h3>
            <p>Pending Appointments</p>
          </div>

          <div className="stat-card">
            <h3>0</h3>
            <p>Completed Appointments</p>
          </div>

        </section>

        <section className="appointments-section">
          <div className="section-heading">
            <div>
              <h2>My Appointments</h2>
              <p>Keep track of your upcoming bookings.</p>
            </div>

            <button className="book-button">
              + Book Appointment
            </button>
          </div>

          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <h3>No Appointments Yet</h3>
            <p>
              You haven't booked any appointments yet.
              Start by choosing a service.
            </p>
            <button className="book-button">
              Explore Services
            </button>
          </div>
        </section>

      </main>
    </div>
  )
}

export default CustomerDashboard