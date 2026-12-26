import { Route, Routes } from 'react-router-dom'
import Onboarding from './pages/Onboarding'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import FindRide from './pages/FindRide'
import AvailableRides from './pages/AvailableRides'
import RideDetails from './pages/RideDetails'
import OfferRide from './pages/OfferRide'
import Bookings from './pages/Bookings'
import Profile from './pages/Profile'
import Register from './pages/Register'
import MyRides from './pages/MyRides'
import Notifications from './pages/Notifications'
import AdminDashboard from './pages/AdminDashboard'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Onboarding />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/rides/find" element={<FindRide />} />
        <Route path="/rides/search" element={<AvailableRides />} />
        <Route path="/rides/:id" element={<RideDetails />} />
      <Route path="/rides/mine" element={<MyRides />} />
      <Route path="/rides/offer" element={<OfferRide />} />
      <Route path="/bookings" element={<Bookings />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/admin" element={<AdminDashboard />} />
       </Route>
    </Routes>
  )
}

export default App