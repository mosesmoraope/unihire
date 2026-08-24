import { useState } from "react"

export default function App() {
  const [page, setPage] = useState("home")
  const [view, setView] = useState("grid")

  const jobs = [
    { id: 1, title: "Night Shift Cashier", employer: "Choppies Supermarket", location: "Gaborone", shift: "10PM - 6AM", rating: 4.5, reviews: 12 },
    { id: 2, title: "Weekend Waiter", employer: "Primi Piatti Restaurant", location: "Gaborone", shift: "Sat & Sun 5PM - 11PM", rating: 4.8, reviews: 8 },
    { id: 3, title: "Petrol Attendant", employer: "Puma Filling Station", location: "Palapye", shift: "Night Shift 8PM - 4AM", rating: 4.2, reviews: 5 },
    { id: 4, title: "Security Guard", employer: "Shield Security", location: "Gaborone", shift: "Weekends 6PM - 6AM", rating: 3.9, reviews: 15 },
    { id: 5, title: "Call Centre Agent", employer: "Mascom", location: "Gaborone", shift: "Evenings 5PM - 10PM", rating: 4.6, reviews: 20 },
    { id: 6, title: "Barista", employer: "Mugg and Bean", location: "Palapye", shift: "Weekends 7AM - 3PM", rating: 4.9, reviews: 7 },
  ]

  const students = [
    { id: 1, name: "Kagiso Molefe", university: "UB", course: "Business", rating: 4.7, reviews: 6 },
    { id: 2, name: "Tebogo Sithole", university: "BIUST", course: "Engineering", rating: 4.9, reviews: 3 },
    { id: 3, name: "Mpho Dlamini", university: "UB", course: "Computer Science", rating: 4.3, reviews: 9 },
  ]

  const renderStars = (rating) => {
    const full = Math.floor(rating)
    const half = rating % 1 >= 0.5
    let stars = ""
    for (let i = 0; i < full; i++) stars += "★"
    if (half) stars += "½"
    return stars
  }

  // Student Dashboard
  if (page === "studentDashboard") {
    return (
      <div className="min-h-screen font-sans bg-gray-100">
        <nav className="flex justify-between items-center px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-lg font-semibold text-green-600 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("home")}>Sign out</span>
        </nav>

        <div className="px-8 pt-6 pb-3">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Welcome back 👋</h2>
          <p className="text-gray-500 text-sm">Here are the latest flexible jobs available for you</p>
        </div>

        <div className="px-8 pb-4 flex gap-3 flex-wrap items-center">
          <input
            type="text"
            placeholder="Search jobs..."
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-green-400 text-sm w-56"
          />
          <select className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-green-400">
            <option value="">All Locations</option>
            <option value="gaborone">Gaborone</option>
            <option value="palapye">Palapye</option>
          </select>
          <select className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-green-400">
            <option value="">All Shifts</option>
            <option value="night">Night Shift</option>
            <option value="weekend">Weekend</option>
            <option value="evening">Evening</option>
          </select>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setView("grid")}
              className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "grid" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}
            >
              ⊞ Grid
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "list" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}
            >
              ☰ List
            </button>
          </div>
        </div>

        {view === "grid" && (
          <div className="px-8 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 pb-12">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-lg p-4 border border-gray-200 hover:border-green-400 hover:shadow-sm transition">
                <h3 className="text-gray-900 font-semibold text-sm mb-1">{job.title}</h3>
                <p className="text-green-600 text-xs mb-1">🏢 {job.employer}</p>
                <p className="text-gray-500 text-xs mb-1">📍 {job.location}</p>
                <p className="text-gray-500 text-xs mb-2">🕐 {job.shift}</p>
                <div className="flex items-center gap-1 mb-3">
                  <span className="text-yellow-400 text-xs">{renderStars(job.rating)}</span>
                  <span className="text-gray-500 text-xs">{job.rating} ({job.reviews} reviews)</span>
                </div>
                <button className="w-full bg-green-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition">
                  Apply Now
                </button>
              </div>
            ))}
          </div>
        )}

        {view === "list" && (
          <div className="px-8 flex flex-col gap-2 pb-12">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-lg px-5 py-3 border border-gray-200 hover:border-green-400 hover:shadow-sm transition flex items-center justify-between">
                <div>
                  <h3 className="text-gray-900 font-semibold text-sm">{job.title}</h3>
                  <p className="text-green-600 text-xs">🏢 {job.employer} &nbsp;📍 {job.location} &nbsp;🕐 {job.shift}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-yellow-400 text-xs">{renderStars(job.rating)}</span>
                    <span className="text-gray-400 text-xs">{job.rating} ({job.reviews} reviews)</span>
                  </div>
                </div>
                <button className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition ml-4 whitespace-nowrap">
                  Apply Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // Rate Employer Page
  if (page === "rateEmployer") {
    return (
      <div className="min-h-screen font-sans bg-gray-100">
        <nav className="flex justify-between items-center px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-lg font-semibold text-green-600 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("studentDashboard")}>Back</span>
        </nav>

        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-md bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Rate your employer</h2>
            <p className="text-gray-500 text-sm mb-6">Help other students by sharing your experience</p>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Employer</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select employer you worked for</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.employer}>{job.employer}</option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-2 block font-medium">Your Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} className="text-3xl text-yellow-400 hover:scale-110 transition">★</button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">How was the pay?</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">How was the work environment?</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>

            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Write a review</label>
              <textarea placeholder="Share your experience to help other students..." rows={3} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm resize-none" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">
                Submit Rating
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Rate Student Page
  if (page === "rateStudent") {
    return (
      <div className="min-h-screen font-sans bg-gray-100">
        <nav className="flex justify-between items-center px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-lg font-semibold text-blue-600 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => setPage("employerDashboard")}>Back</span>
        </nav>

        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-md bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Rate a student</h2>
            <p className="text-gray-500 text-sm mb-6">Help employers know which students are reliable and hardworking</p>

            <div className="mb-4">
  <label className="text-gray-700 text-sm mb-1 block font-medium">Student Username</label>
  <input type="text" placeholder="Enter the student username e.g. kagiso.molefe" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
</div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-2 block font-medium">Your Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} className="text-3xl text-yellow-400 hover:scale-110 transition">★</button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">How was their punctuality?</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">How was their work quality?</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Would you hire them again?</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select</option>
                <option value="yes">Yes definitely</option>
                <option value="maybe">Maybe</option>
                <option value="no">No</option>
              </select>
            </div>

            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Write a review</label>
              <textarea placeholder="Share your experience with this student..." rows={3} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm resize-none" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
                Submit Rating
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Post a Job
  if (page === "postJob") {
    return (
      <div className="min-h-screen font-sans bg-gray-100">
        <nav className="flex justify-between items-center px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-lg font-semibold text-blue-600 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => setPage("employerDashboard")}>Back to dashboard</span>
        </nav>

        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-lg bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Post a New Job</h2>
            <p className="text-gray-500 text-sm mb-6">Fill in the details and students will see it immediately</p>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Job Title</label>
              <input type="text" placeholder="e.g. Night Shift Cashier" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Job Description</label>
              <textarea placeholder="Describe the role, responsibilities and requirements..." rows={3} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm resize-none" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Location</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select location</option>
                <option value="gaborone">Gaborone</option>
                <option value="palapye">Palapye</option>
                <option value="francistown">Francistown</option>
                <option value="maun">Maun</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Shift Type</label>
              <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select shift type</option>
                <option value="night">Night Shift</option>
                <option value="weekend">Weekend Only</option>
                <option value="evening">Evenings</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Shift Hours</label>
              <input type="text" placeholder="e.g. 10PM - 6AM or Sat & Sun 5PM - 11PM" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Number of Students Needed</label>
              <input type="number" placeholder="e.g. 2" min="1" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>

            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Contact Number</label>
              <input type="tel" placeholder="+267 7X XXX XXX" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
                Post Job
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Employer Dashboard
  if (page === "employerDashboard") {
    return (
      <div className="min-h-screen font-sans bg-gray-100">
        <nav className="flex justify-between items-center px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-lg font-semibold text-blue-600 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => setPage("home")}>Sign out</span>
        </nav>

        <div className="px-8 pt-6 pb-3 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-1">Employer Dashboard 🏢</h2>
            <p className="text-gray-500 text-sm">Manage your job listings and applicants</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPage("rateStudent")} className="bg-yellow-400 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-500 transition">
              ★ Rate a Student
            </button>
            <button onClick={() => setPage("postJob")} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              + Post a Job
            </button>
          </div>
        </div>

        <div className="px-8 pb-4 flex gap-3 flex-wrap items-center">
          <input
            type="text"
            placeholder="Search listings..."
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-blue-400 text-sm w-56"
          />
          <select className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-blue-400">
            <option value="">All Locations</option>
            <option value="gaborone">Gaborone</option>
            <option value="palapye">Palapye</option>
          </select>
          <select className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-blue-400">
            <option value="">All Shifts</option>
            <option value="night">Night Shift</option>
            <option value="weekend">Weekend</option>
            <option value="evening">Evening</option>
          </select>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setView("grid")}
              className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "grid" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-600 border-gray-300"}`}
            >
              ⊞ Grid
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "list" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-600 border-gray-300"}`}
            >
              ☰ List
            </button>
          </div>
        </div>

        <div className="px-8 pb-12">
          {view === "grid" && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="text-5xl mb-4">📋</div>
              <h3 className="text-gray-700 font-semibold text-lg mb-2">No active listings yet</h3>
              <p className="text-gray-400 text-sm mb-6">Post your first job and start connecting with verified university students</p>
              <button onClick={() => setPage("postJob")} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
                + Post your first job
              </button>
            </div>
          )}

          {view === "list" && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="text-5xl mb-4">📋</div>
              <h3 className="text-gray-700 font-semibold text-lg mb-2">No active listings yet</h3>
              <p className="text-gray-400 text-sm mb-6">Post your first job and start connecting with verified university students</p>
              <button onClick={() => setPage("postJob")} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
                + Post your first job
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Employer Signup
  if (page === "employerSignup") {
    return (
      <div className="min-h-screen font-sans" style={{backgroundImage: "url('/student.jpeg')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed"}}>
        <div style={{backgroundColor: "rgba(0,0,0,0.7)", minHeight: "100vh"}}>
          <nav className="flex justify-between items-center px-8 py-4 bg-transparent border-b border-gray-600">
            <span className="text-xl font-medium text-green-400 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
            <span className="text-sm text-white cursor-pointer hover:text-green-400" onClick={() => setPage("home")}>Back to home</span>
          </nav>

          <div className="flex justify-center items-center px-6 py-12">
            <div className="w-full max-w-md rounded-xl p-8" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Create employer account</h2>
              <p className="text-gray-300 text-sm text-center mb-6">Post flexible shifts and hire verified university students</p>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Name</label>
                <input type="text" placeholder="Enter your business name" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Type</label>
                <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400">
                  <option value="">Select business type</option>
                  <option value="restaurant">Restaurant / Cafe</option>
                  <option value="retail">Retail / Supermarket</option>
                  <option value="security">Security Company</option>
                  <option value="petrol">Petrol Station</option>
                  <option value="hotel">Hotel / Lodge</option>
                  <option value="callcentre">Call Centre</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Location</label>
                <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400">
                  <option value="">Select location</option>
                  <option value="gaborone">Gaborone</option>
                  <option value="palapye">Palapye</option>
                  <option value="francistown">Francistown</option>
                  <option value="maun">Maun</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Email</label>
                <input type="email" placeholder="business@email.com" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Phone Number</label>
                <input type="tel" placeholder="+267 7X XXX XXX" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>

              <div className="mb-6">
                <label className="text-white text-sm mb-1 block">Password</label>
                <input type="password" placeholder="Create a password" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>

              <button onClick={() => setPage("employerDashboard")} className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition">
                Create employer account
              </button>

              <p className="text-center text-gray-300 text-sm mt-4">
                Already have an account?{" "}
                <span className="text-blue-400 cursor-pointer hover:underline">Sign in</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Student Signup
  if (page === "studentSignup") {
    return (
      <div className="min-h-screen font-sans" style={{backgroundImage: "url('/student.jpeg')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed"}}>
        <div style={{backgroundColor: "rgba(0,0,0,0.7)", minHeight: "100vh"}}>
          <nav className="flex justify-between items-center px-8 py-4 bg-transparent border-b border-gray-600">
            <span className="text-xl font-medium text-green-400 cursor-pointer" onClick={() => setPage("home")}>UniHire</span>
            <span className="text-sm text-white cursor-pointer hover:text-green-400" onClick={() => setPage("home")}>Back to home</span>
          </nav>

          <div className="flex justify-center items-center px-6 py-12">
            <div className="w-full max-w-md rounded-xl p-8" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Create student account</h2>
              <p className="text-gray-300 text-sm text-center mb-6">Join UniHire and find flexible jobs around your classes</p>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Full Name</label>
                <input type="text" placeholder="Enter your full name" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">University</label>
                <select className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400">
                  <option value="">Select your university</option>
                  <option value="ub">University of Botswana (UB)</option>
                  <option value="biust">BIUST</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Student Number</label>
                <input type="text" placeholder="Enter your student number" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>

              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">University Email</label>
                <input type="email" placeholder="yourname@ub.bw" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>

              <div className="mb-6">
                <label className="text-white text-sm mb-1 block">Password</label>
                <input type="password" placeholder="Create a password" className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>

              <button onClick={() => setPage("studentDashboard")} className="w-full bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition">
                Create account
              </button>

              <p className="text-center text-gray-300 text-sm mt-4">
                Already have an account?{" "}
                <span className="text-green-400 cursor-pointer hover:underline">Sign in</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Home Page
  return (
    <div className="min-h-screen font-sans" style={{backgroundImage: "url('/student.jpeg')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed"}}>
      <div style={{backgroundColor: "rgba(0,0,0,0.6)", minHeight: "100vh"}}>

        <nav className="flex justify-between items-center px-8 py-4 bg-transparent border-b border-gray-600">
          <span className="text-xl font-medium text-green-400">UniHire</span>
          <span className="text-sm text-white cursor-pointer hover:text-green-400">Sign in</span>
        </nav>

        <div className="text-center px-6 pt-16 pb-8">
          <h1 className="text-4xl font-bold text-white mb-3">
            Find flexible work around your studies
          </h1>
          <p className="text-gray-300 text-base mb-10">
            UniHire connects Botswana university students with part-time jobs that fit their schedule
          </p>

          <div className="flex flex-row justify-center gap-6 px-4">
            <div onClick={() => setPage("studentSignup")} className="border border-gray-400 rounded-xl p-8 w-64 hover:border-green-400 transition cursor-pointer" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4 text-green-600 text-xl">🎓</div>
              <h2 className="text-lg font-medium text-white mb-2">I am a student</h2>
              <p className="text-sm text-white mb-10 leading-relaxed">Find part-time and night shift jobs near your campus that work around your classes</p>
              <button className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">Get started as student</button>
            </div>

            <div onClick={() => setPage("employerSignup")} className="border border-gray-400 rounded-xl p-8 w-64 hover:border-blue-400 transition cursor-pointer" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600 text-xl">🏪</div>
              <h2 className="text-lg font-medium text-white mb-2">I am an employer</h2>
              <p className="text-sm text-white mb-6 leading-relaxed">Post flexible shifts and connect with verified university students ready to work</p>
              <button className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">Get started as employer</button>
            </div>
          </div>
        </div>

        <div className="text-center py-4 text-sm text-gray-300">
          Already have an account?{" "}
          <span className="text-green-400 font-medium cursor-pointer hover:underline">Sign in</span>
        </div>

        <div className="flex flex-wrap justify-center gap-6 px-8 py-6 border-t border-gray-600 mt-4">
          {["UB verified students", "BIUST verified students", "Flexible shifts only", "Free to join"].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-gray-300">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              {item}
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}