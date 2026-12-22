import { useState, useEffect } from "react"
import { auth, db } from "./firebase"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth"
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, query, where, increment, setDoc, getDoc } from "firebase/firestore"

export default function App() {
  const [page, setPage] = useState("home")
  const [view, setView] = useState("grid")
  const [loading, setLoading] = useState(false)
  const [jobsLoading, setJobsLoading] = useState(true)
  const [error, setError] = useState("")
  const [user, setUser] = useState(null)
  const [realJobs, setRealJobs] = useState([])
  const [employers, setEmployers] = useState([])
  const [applicants, setApplicants] = useState([])
  const [reports, setReports] = useState([])
  const [reportingJob, setReportingJob] = useState(null)
  const [reportForm, setReportForm] = useState({ reason: "", details: "" })
  const [selectedJobId, setSelectedJobId] = useState(null)
  const [signInForm, setSignInForm] = useState({ email: "", password: "" })
  const [studentForm, setStudentForm] = useState({ fullName: "", university: "", studentNumber: "", email: "", password: "" })
  const [employerForm, setEmployerForm] = useState({ businessName: "", businessType: "", location: "", email: "", phone: "", password: "", cipaNumber: "", address: "" })
  const [jobForm, setJobForm] = useState({ title: "", description: "", location: "", shiftType: "", shiftHours: "", studentsNeeded: "", contact: "" })
  const [hiredStudents, setHiredStudents] = useState([])
  const [savedProfile, setSavedProfile] = useState(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterLocation, setFilterLocation] = useState("")
  const [filterShift, setFilterShift] = useState("")
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [legalFrom, setLegalFrom] = useState("home")
  const [applyForm, setApplyForm] = useState({ experience: "", skills: "", availability: "", course: "", coverNote: "", whatsapp: "", dateOfBirth: "" })
   const [profileForm, setProfileForm] = useState({
  fullName: "", nationality: "", university: "", studentNumber: "", course: "", yearOfStudy: "", skills: "", availability: "", bio: ""
})
  const [selectedJob, setSelectedJob] = useState(null)

    const ADMIN_EMAIL = "unihireadmin@gmail.com"
 
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser)
      if (!currentUser) return
      try {
        let target = null
        if (currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) target = "adminDashboard"
        else {
          const snap = await getDoc(doc(db, "users", currentUser.uid))
          if (snap.exists()) target = snap.data().role === "employer" ? "employerDashboard" : "studentDashboard"
        }
        if (target) setPage(p => (p === "home" ? target : p))
      } catch (err) { console.error("Error checking role:", err) }
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) {
      setSavedProfile(null)
      return
    }
    const loadProfile = async () => {
      try {
        const snap = await getDoc(doc(db, "profiles", user.uid))
        if (snap.exists()) {
          const { uid, email, updatedAt, ...rest } = snap.data()
          setProfileForm(current => ({ ...current, ...rest }))
          setSavedProfile(rest)
        } else {
          setSavedProfile(null)
        }
      } catch (err) {
        console.error("Error loading profile:", err)
      }
    }
    loadProfile()
  }, [user])

  useEffect(() => {
    if (!user) return
    const isAdminUser = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    const toList = (snap) => snap.docs.map(d => ({ id: d.id, ...d.data() }))
    const mergeById = (...lists) => {
      const map = new Map()
      lists.flat().forEach(item => map.set(item.id, item))
      return [...map.values()]
    }

    const loadAll = async () => {
      try {
        setRealJobs(toList(await getDocs(collection(db, "jobs"))))
      } catch (err) { console.error("Error loading jobs:", err) }

      try {
        setEmployers(toList(await getDocs(collection(db, "employers"))))
      } catch (err) { console.error("Error loading employers:", err) }

      try {
        if (isAdminUser) {
          setApplicants(toList(await getDocs(collection(db, "applications"))))
        } else {
          const [mine, forMe] = await Promise.all([
            getDocs(query(collection(db, "applications"), where("studentUid", "==", user.uid))),
            getDocs(query(collection(db, "applications"), where("employerUid", "==", user.uid)))
          ])
          setApplicants(mergeById(toList(mine), toList(forMe)))
        }
      } catch (err) { console.error("Error loading applicants:", err) }

      try {
        if (isAdminUser) {
          setHiredStudents(toList(await getDocs(collection(db, "hires"))))
        } else {
          const [mine, forMe] = await Promise.all([
            getDocs(query(collection(db, "hires"), where("studentUid", "==", user.uid))),
            getDocs(query(collection(db, "hires"), where("employerUid", "==", user.uid)))
          ])
          setHiredStudents(mergeById(toList(mine), toList(forMe)))
        }
      } catch (err) { console.error("Error loading hires:", err) }

      try {
        if (isAdminUser) {
          setReports(toList(await getDocs(collection(db, "reports"))))
        }
      } catch (err) { console.error("Error loading reports:", err) }
      finally { setJobsLoading(false) }
    }
    setJobsLoading(true)
    loadAll()
  }, [user])

  const handleStudentSignup = async () => {
    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.")
      return
    }
    setLoading(true)
    setError("")
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, studentForm.email, studentForm.password)
      await setDoc(doc(db, "users", userCredential.user.uid), {
        role: "student",
        email: studentForm.email,
        createdAt: new Date()
      })
      await addDoc(collection(db, "students"), {
        uid: userCredential.user.uid,
        fullName: studentForm.fullName,
        university: studentForm.university,
        studentNumber: studentForm.studentNumber,
        email: studentForm.email,
        acceptedTermsAt: new Date(),
        createdAt: new Date()
      })
      setUser(userCredential.user)
      if (userCredential.user.email === ADMIN_EMAIL) {
        setPage("adminDashboard")
      } else {
        setPage("studentDashboard")
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleEmployerSignup = async () => {
    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.")
      return
    }
    setLoading(true)
    setError("")
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, employerForm.email, employerForm.password)
      await setDoc(doc(db, "users", userCredential.user.uid), {
        role: "employer",
        email: employerForm.email,
        createdAt: new Date()
      })
      await addDoc(collection(db, "employers"), {
        uid: userCredential.user.uid,
        businessName: employerForm.businessName,
        businessType: employerForm.businessType,
        location: employerForm.location,
        email: employerForm.email,
        phone: employerForm.phone,
        cipaNumber: employerForm.cipaNumber,
        address: employerForm.address,
        verified: false,
        verificationStatus: "pending",
        verificationReason: "",
        acceptedTermsAt: new Date(),
        createdAt: new Date()
      })
      const employerSnapshot = await getDocs(collection(db, "employers"))
      setEmployers(employerSnapshot.docs.map(employerDoc => ({ id: employerDoc.id, ...employerDoc.data() })))
      setUser(userCredential.user)
      if (userCredential.user.email === ADMIN_EMAIL) {
        setPage("adminDashboard")
      } else {
        setPage("employerDashboard")
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleSignIn = async () => {
    setLoading(true)
    setError("")
    try {
      const cred = await signInWithEmailAndPassword(auth, signInForm.email.trim(), signInForm.password)
      setUser(cred.user)
      if (cred.user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        setPage("adminDashboard")
      } else {
        const snap = await getDoc(doc(db, "users", cred.user.uid))
        const role = snap.exists() ? snap.data().role : null
        if (role === "student") setPage("studentDashboard")
        else if (role === "employer") setPage("employerDashboard")
        else {
          await signOut(auth)
          setUser(null)
          setError("We couldn't find a role for this account. Please contact support.")
        }
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleSignOut = async () => {
    await signOut(auth)
    setUser(null)
    setSavedProfile(null)
    setEditingProfile(false)
    setProfileForm({ fullName: "", nationality: "", university: "", studentNumber: "", course: "", yearOfStudy: "", skills: "", availability: "", bio: "" })
    setPage("home")
  }

  const handlePostJob = async () => {
    setLoading(true)
    setError("")
    try {
      const currentUid = auth.currentUser?.uid
      if (!currentUid) {
        setError("You are not signed in. Please sign in again.")
        setLoading(false)
        return
      }
      await addDoc(collection(db, "jobs"), {
        title: jobForm.title,
        description: jobForm.description,
        location: jobForm.location,
        shiftType: jobForm.shiftType,
        shiftHours: jobForm.shiftHours,
        studentsNeeded: jobForm.studentsNeeded,
        contact: jobForm.contact,
        employerUid: currentUid,
        createdAt: new Date(),
        rating: 0,
        reviews: 0,
        status: "pending"
      })
      setJobForm({ title: "", description: "", location: "", shiftType: "", shiftHours: "", studentsNeeded: "", contact: "" })
      const querySnapshot = await getDocs(collection(db, "jobs"))
      setRealJobs(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })))
      alert("Job submitted! It will go live once UniHire approves it.")
      setPage("employerDashboard")
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

    const handleApply = (jobId) => {
    if (!user) {
      setPage("signIn")
      return
    }
    const job = realJobs.find(j => j.id === jobId)
    setSelectedJob(job)
    setPage("applyJob")
  }
    const calcAge = (dob) => {
    const birth = new Date(dob)
    if (!dob || isNaN(birth)) return null
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const m = today.getMonth() - birth.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
    return age
  }

    const handleSubmitApplication = async () => {
    const age = calcAge(applyForm.dateOfBirth)
    if (age === null) {
      alert("Please enter your date of birth.")
      return
    }
    if (age < 18) {
      alert("You must be 18 or older to apply through UniHire.")
      return
    }
    setLoading(true)
    try {
            await addDoc(collection(db, "applications"), {
        jobId: selectedJob.id,
        jobTitle: selectedJob.title,
        jobLocation: selectedJob.location,
        studentUid: user.uid,
        studentEmail: user.email,
        employerUid: selectedJob.employerUid,
        experience: applyForm.experience,
        skills: applyForm.skills,
        availability: applyForm.availability,
        course: applyForm.course,
        coverNote: applyForm.coverNote,
        whatsapp: applyForm.whatsapp,
        ageAtApplication: age,
        appliedAt: new Date(),
        status: "pending"
      })
      setApplyForm({ experience: "", skills: "", availability: "", course: "", coverNote: "", whatsapp: "", dateOfBirth: "" })
      setPage("studentDashboard")
      alert("Application submitted successfully!")
    } catch (err) {
      console.error("Error applying:", err)
    }
    setLoading(false)
  }

  const handleSaveProfile = async () => {
    setLoading(true)
    try {
      await setDoc(doc(db, "profiles", user.uid), {
        ...profileForm,
        uid: user.uid,
        email: user.email,
        updatedAt: new Date()
      })
      setSavedProfile(profileForm)
      setEditingProfile(false)
      alert("Profile saved successfully!")
      setPage("studentProfile")
    } catch (err) {
      console.error("Error saving profile:", err)
      alert("Could not save your profile. Please try again.")
    }
    setLoading(false)
  }

  const handleHireStudent = async (app) => {
    const confirmed = window.confirm(
      "Before hiring: please verify this student's ID in person before they start work, to confirm their identity and that they are 18 or older. UniHire does not verify ID documents.\n\nContinue?"
    )
    if (!confirmed) return
    const contractEnd = prompt("Enter contract end date (e.g. 2026-11-30):")
    if (!contractEnd) return
    try {
      await addDoc(collection(db, "hires"), {
        jobId: app.jobId,
        jobTitle: app.jobTitle,
        studentUid: app.studentUid,
        studentEmail: app.studentEmail,
        employerUid: user.uid,
        experience: app.experience,
        skills: app.skills,
        availability: app.availability,
        course: app.course,
        coverNote: app.coverNote,
        contractStart: new Date(),
        contractEnd: new Date(contractEnd),
        status: "active",
        hiredAt: new Date()
      })
      await updateDoc(doc(db, "jobs", app.jobId), { hiredCount: increment(1) })
      setRealJobs(prev => prev.map(j => j.id === app.jobId ? { ...j, hiredCount: (j.hiredCount || 0) + 1 } : j))
      setHiredStudents(prev => [...prev, { id: Date.now().toString(), jobId: app.jobId, studentUid: app.studentUid, studentEmail: app.studentEmail, employerUid: user.uid, contractEnd: new Date(contractEnd) }])
      alert(`${app.studentEmail} has been hired successfully!`)
    } catch (err) {
      console.error("Error hiring student:", err)
    }
  }

  const handleRemoveJob = async (jobId) => {
    if (window.confirm("Are you sure you want to remove this job?")) {
      try {
        await deleteDoc(doc(db, "jobs", jobId))
        setRealJobs(currentJobs => currentJobs.filter(job => job.id !== jobId))
      } catch (err) {
        console.error("Error removing job:", err)
      }
    }
  }

  const handleApproveJob = async (jobId) => {
    try {
      await updateDoc(doc(db, "jobs", jobId), { status: "approved" })
      setRealJobs(currentJobs => currentJobs.map(job =>
        job.id === jobId ? { ...job, status: "approved" } : job
      ))
    } catch (err) {
      console.error("Error approving job:", err)
      setError("Could not approve this job. Please try again.")
    }
  }

  const handleRejectJob = async (jobId) => {
    if (window.confirm("Are you sure you want to reject and delete this job?")) {
      try {
        await deleteDoc(doc(db, "jobs", jobId))
        setRealJobs(currentJobs => currentJobs.filter(job => job.id !== jobId))
      } catch (err) {
        console.error("Error rejecting job:", err)
        setError("Could not reject this job. Please try again.")
      }
    }
  }

  const handleVerifyCompany = async (employerId) => {
    try {
      await updateDoc(doc(db, "employers", employerId), {
        verificationStatus: "verified",
        verificationReason: "",
        verifiedAt: new Date()
      })
      setEmployers(currentEmployers => currentEmployers.map(employer =>
        employer.id === employerId
          ? { ...employer, verificationStatus: "verified", verificationReason: "", verifiedAt: new Date() }
          : employer
      ))
    } catch (err) {
      console.error("Error verifying company:", err)
      setError("Could not verify this company. Check your Firestore permissions and try again.")
    }
  }

  const handleRejectCompany = async (employerId) => {
    const reason = window.prompt("Why are you rejecting this company? (Optional)")
    if (reason === null) return
    try {
      await updateDoc(doc(db, "employers", employerId), {
        verificationStatus: "rejected",
        verificationReason: reason.trim(),
        verifiedAt: null
      })
      setEmployers(currentEmployers => currentEmployers.map(employer =>
        employer.id === employerId
          ? { ...employer, verificationStatus: "rejected", verificationReason: reason.trim(), verifiedAt: null }
          : employer
      ))
    } catch (err) {
      console.error("Error rejecting company:", err)
      setError("Could not reject this company. Check your Firestore permissions and try again.")
    }
  }

  const handleReportJob = (job) => {
    setReportingJob(job)
    setReportForm({ reason: "", details: "" })
    setError("")
    setPage("reportJob")
  }

  const handleSubmitReport = async () => {
    if (!reportForm.reason) {
      setError("Please choose a reason.")
      return
    }
    if (!user || !reportingJob) {
      setError("Please sign in again and select a job to report.")
      return
    }
    setLoading(true)
    setError("")
    try {
      await addDoc(collection(db, "reports"), {
        jobId: reportingJob.id,
        jobTitle: reportingJob.title,
        employerUid: reportingJob.employerUid,
        reporterUid: user.uid,
        reason: reportForm.reason,
        details: reportForm.details.trim(),
        status: "open",
        createdAt: new Date()
      })
      alert("Thank you. Your report has been sent to UniHire for review.")
      setPage("studentDashboard")
    } catch (err) {
      console.error("Error sending report:", err)
      setError("Could not send your report. Please try again.")
    }
    setLoading(false)
  }

  const handleResolveReport = async (report, removeJob) => {
    try {
      if (removeJob) {
        if (!window.confirm("Remove this job from UniHire?")) return
        await deleteDoc(doc(db, "jobs", report.jobId))
        setRealJobs(current => current.filter(j => j.id !== report.jobId))
      }
      await updateDoc(doc(db, "reports", report.id), {
        status: removeJob ? "actioned" : "dismissed",
        resolvedAt: new Date()
      })
      setReports(current => current.map(r => r.id === report.id ? { ...r, status: removeJob ? "actioned" : "dismissed" } : r))
    } catch (err) {
      console.error("Error resolving report:", err)
      setError("Could not update this report.")
    }
  }

  const getEmployerForJob = (job) => employers.find(employer => employer.uid === job.employerUid)

  const isEmployerVerified = (job) => getEmployerForJob(job)?.verificationStatus === "verified"

  const renderVerifiedBadge = (job) => isEmployerVerified(job) ? (
    <span className="bg-green-100 text-green-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">✓ Verified</span>
  ) : (
    <span className="bg-gray-100 text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-full">Verification pending</span>
  )

  const handleViewApplicants = (jobId) => {
    setSelectedJobId(jobId)
    setPage("viewApplicants")
  }

  const filteredJobs = realJobs
    .filter(job => {
      const employer = getEmployerForJob(job)
      const isApproved = job.status === "approved"
      const isRejected = employer?.verificationStatus === "rejected"
      const matchesVerified = !verifiedOnly || employer?.verificationStatus === "verified"
      const matchesSearch = job.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employer?.businessName?.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesLocation = filterLocation === "" || job.location === filterLocation
      const matchesShift = filterShift === "" || job.shiftType === filterShift
      return isApproved && !isRejected && matchesVerified && matchesSearch && matchesLocation && matchesShift
    })
    .sort((a, b) => Number(isEmployerVerified(b)) - Number(isEmployerVerified(a)))

  const filteredEmployerJobs = realJobs.filter(job => {
    const isOwner = job.employerUid === user?.uid
    const matchesSearch = job.title?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesLocation = filterLocation === "" || job.location === filterLocation
    const matchesShift = filterShift === "" || job.shiftType === filterShift
    return isOwner && matchesSearch && matchesLocation && matchesShift
  })

  const getHireCount = (jobId) => realJobs.find(j => j.id === jobId)?.hiredCount || 0

  const isJobFilled = (job) => {
    const hireCount = getHireCount(job.id)
    const needed = parseInt(job.studentsNeeded) || 0
    return needed > 0 && hireCount >= needed
  }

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
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <div className="flex gap-4 items-center">
            <span className="text-sm font-medium text-gray-700 cursor-pointer hover:text-green-600" onClick={() => setPage("studentProfile")}>My Profile</span>
            <span className="text-sm font-medium text-gray-700 cursor-pointer hover:text-green-600" onClick={handleSignOut}>Sign out</span>
          </div>
        </nav>

        <div className="px-4 sm:px-8 pt-6 pb-3">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Welcome back 👋</h2>
          <p className="text-gray-500 text-sm">Here are the latest flexible jobs available for you</p>
        </div>

        <div className="max-w-6xl mx-auto">
        <div className="px-4 sm:px-8 pb-4 flex gap-4 flex-wrap items-center">
          <input
            type="text"
            placeholder="Search jobs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-green-400 text-sm w-56"
          />
          <select
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-green-400">
            <option value="">All Locations</option>
            <option value="Gaborone">Gaborone</option>
            <option value="Palapye">Palapye</option>
            <option value="Francistown">Francistown</option>
            <option value="Maun">Maun</option>
          </select>
          <select
            value={filterShift}
            onChange={(e) => setFilterShift(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-green-400">
            <option value="">All Shifts</option>
            <option value="Night Shift">Night Shift</option>
            <option value="Weekend Only">Weekend</option>
            <option value="Evenings">Evening</option>
            <option value="Flexible">Flexible</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
            Verified employers only
          </label>
          {(searchQuery || filterLocation || filterShift || verifiedOnly) && (
            <button
              onClick={() => { setSearchQuery(""); setFilterLocation(""); setFilterShift(""); setVerifiedOnly(false) }}
              className="px-3 py-2 rounded-lg border border-red-200 text-red-500 text-sm hover:bg-red-50 transition">
              Clear filters
            </button>
          )}
          <div className="ml-auto hidden sm:flex gap-2">
            <button onClick={() => setView("grid")} className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "grid" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}>⊞ Grid</button>
            <button onClick={() => setView("list")} className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "list" ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600 border-gray-300"}`}>☰ List</button>
          </div>
        </div>

        {view === "grid" && (
          <div className="px-4 sm:px-8 pb-12">
            {jobsLoading ? (
              <div className="flex items-center justify-center py-24 text-gray-500 text-sm">Loading jobs...</div>
            ) : filteredJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-gray-700 font-semibold text-lg mb-2">No jobs found</h3>
                <p className="text-gray-400 text-sm">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredJobs.map((job) => (
                  <div key={job.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-gray-900 font-semibold text-sm">{job.title}</h3>
                      {isJobFilled(job) && (
                        <span className="bg-red-100 text-red-500 text-xs px-2 py-0.5 rounded-full">Filled</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap mb-1">
                      <p className="text-gray-600 text-xs">{getEmployerForJob(job)?.businessName || "Employer"}</p>
                      {renderVerifiedBadge(job)}
                    </div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full">📍 {job.location}</span>
                      <span className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full">🕐 {job.shiftHours}</span>
                      {job.shiftType && <span className="bg-green-50 text-green-700 text-xs px-2.5 py-1 rounded-full">{job.shiftType}</span>}
                    </div>
                    {job.description && (
                      <p className="text-gray-600 text-xs leading-relaxed mb-3 line-clamp-3">{job.description}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mb-4">
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.location || ""}, Botswana`)}`}
                        target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full no-underline transition">📍 View on map</a>
                      <a href={`https://wa.me/?text=${encodeURIComponent(`Check out this job on UniHire:\n${job.title}\nLocation: ${job.location || "Not specified"}\nHours: ${job.shiftHours || "Not specified"}\n${job.description || ""}\n\nView UniHire: ${window.location.origin}\n\nSafety reminder: Take extra care: meet in a public place, tell a friend where you are going, and never pay or share ID or bank details.`)}`}
                        target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full no-underline transition">👥 Share with a friend</a>
                    </div>
                    {isJobFilled(job) ? (
                      <button disabled className="w-full bg-gray-300 text-gray-500 py-1.5 rounded-lg text-xs font-medium cursor-not-allowed">
                        Position Filled
                      </button>
                    ) : (
                      <button onClick={() => handleApply(job.id)} className="w-full bg-green-600 text-white rounded-xl py-2.5 font-semibold active:scale-95 transition text-xs hover:bg-green-700">Apply Now</button>
                    )}
                    <button onClick={() => handleReportJob(job)} className="w-full mt-2 text-xs text-gray-400 hover:text-red-500 transition">Report this job</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "list" && (
          <div className="px-4 sm:px-8 pb-12">
            {jobsLoading ? (
              <div className="flex items-center justify-center py-24 text-gray-500 text-sm">Loading jobs...</div>
            ) : filteredJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-gray-700 font-semibold text-lg mb-2">No jobs found</h3>
                <p className="text-gray-400 text-sm">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredJobs.map((job) => (
                  <div key={job.id} className="bg-white rounded-lg px-5 py-3 border border-gray-200 hover:border-green-400 hover:shadow-sm transition flex items-center justify-between">
                    <div>
                      <h3 className="text-gray-900 font-semibold text-sm">{job.title}</h3>
                      <div className="flex items-center gap-1 flex-wrap mt-0.5 mb-1">
                        <span className="text-gray-600 text-xs">{getEmployerForJob(job)?.businessName || "Employer"}</span>
                        {renderVerifiedBadge(job)}
                      </div>
                      <p className="text-green-600 text-xs">📍 {job.location} &nbsp;🕐 {job.shiftHours}</p>
                      {job.description && (
                        <p className="text-gray-600 text-xs leading-relaxed mt-2 max-w-2xl line-clamp-2">{job.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-4">
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.location || ""}, Botswana`)}`}
                          target="_blank" rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full no-underline transition">📍 View on map</a>
                        <a href={`https://wa.me/?text=${encodeURIComponent(`Check out this job on UniHire:\n${job.title}\nLocation: ${job.location || "Not specified"}\nHours: ${job.shiftHours || "Not specified"}\n${job.description || ""}\n\nView UniHire: ${window.location.origin}\n\nSafety reminder: Take extra care: meet in a public place, tell a friend where you are going, and never pay or share ID or bank details.`)}`}
                          target="_blank" rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full no-underline transition">👥 Share with a friend</a>
                      </div>
                    </div>
                    <div className="flex flex-col items-end ml-4">
                      {isJobFilled(job) ? (
                        <button disabled className="bg-gray-300 text-gray-500 px-4 py-1.5 rounded-lg text-xs font-medium cursor-not-allowed whitespace-nowrap">
                          Position Filled
                        </button>
                      ) : (
                        <button onClick={() => handleApply(job.id)} className="bg-green-600 text-white px-4 rounded-xl py-2.5 font-semibold active:scale-95 transition text-xs hover:bg-green-700 whitespace-nowrap">Apply Now</button>
                      )}
                      <button onClick={() => handleReportJob(job)} className="mt-1 text-xs text-gray-400 hover:text-red-500">Report</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    )
  }

    // View Applicants Page
  if (page === "viewApplicants") {
    const jobApplicants = applicants.filter(app => app.jobId === selectedJobId)
    const activeHires = hiredStudents.filter(h => h.jobId === selectedJobId)

    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => setPage("employerDashboard")}>← Back to dashboard</span>
        </nav>

        <div className="max-w-3xl mx-auto px-6 py-8">

          {/* Stats Bar */}
          <div className="flex gap-4 mb-8">
            <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
              <p className="text-2xl font-bold text-gray-900">{jobApplicants.length}</p>
              <p className="text-gray-400 text-xs mt-1">Total Applicants</p>
            </div>
            <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
              <p className="text-2xl font-bold text-green-600">{activeHires.length}</p>
              <p className="text-gray-400 text-xs mt-1">Hired</p>
            </div>
            <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
              <p className="text-2xl font-bold text-yellow-500">{jobApplicants.length - activeHires.length}</p>
              <p className="text-gray-400 text-xs mt-1">Pending</p>
            </div>
          </div>

          {/* Applicants */}
          <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">Applications</h3>

          {jobApplicants.length === 0 ? (
            <div className="bg-white rounded-xl p-12 border border-gray-200 text-center">
              <div className="text-5xl mb-4">👤</div>
              <h3 className="text-gray-700 font-semibold text-lg mb-2">No applicants yet</h3>
              <p className="text-gray-400 text-sm">Students will appear here when they apply</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4 mb-8">
              {jobApplicants.map((app) => {
                const isHired = hiredStudents.some(h => h.studentUid === app.studentUid && h.jobId === app.jobId)
                return (
                  <div key={app.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${isHired ? "border-green-200" : "border-gray-200"}`}>

                    {/* Card Header */}
                    <div className={`px-6 py-3 flex items-center justify-between ${isHired ? "bg-green-50" : "bg-gray-50"}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${isHired ? "bg-green-500" : "bg-blue-500"}`}>
                          {app.studentEmail?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-gray-900 font-semibold text-sm">{app.studentEmail}</p>
                          <p className="text-gray-400 text-xs">Applied recently</p>
                        </div>
                      </div>
                      {isHired ? (
                        <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">✅ Hired</span>
                      ) : (
                        <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1 rounded-full">⏳ Pending</span>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="px-6 py-4">
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div>
                          <p className="text-gray-400 text-xs mb-0.5">Experience</p>
                          <p className="text-gray-800 text-sm font-medium">{app.experience || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-0.5">Availability</p>
                          <p className="text-gray-800 text-sm font-medium">{app.availability || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-0.5">Course</p>
                          <p className="text-gray-800 text-sm font-medium">{app.course || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-0.5">Skills</p>
                          <p className="text-gray-800 text-sm font-medium">{app.skills || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-0.5">Age</p>
                          <p className="text-gray-800 text-sm font-medium">{app.ageAtApplication ? `${app.ageAtApplication} years` : "Not provided"}</p>
                        </div>
                      </div>

                      {app.coverNote && (
                        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 mb-4">
                          <p className="text-blue-400 text-xs mb-1 font-medium">COVER NOTE</p>
                          <p className="text-gray-700 text-sm leading-relaxed">{app.coverNote}</p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        <a href={`https://wa.me/${app.whatsapp?.replace(/\s/g, "").replace("+", "") || ""}`}
                          target="_blank" rel="noreferrer"
                          className="flex-1 flex items-center justify-center gap-1 bg-green-500 text-white py-2 rounded-lg text-xs font-semibold hover:bg-green-600 transition">
                          💬 WhatsApp
                        </a>
                        <a href={`mailto:${app.studentEmail}`}
                          className="flex-1 flex items-center justify-center gap-1 bg-gray-100 text-gray-700 py-2 rounded-lg text-xs font-semibold hover:bg-gray-200 transition">
                          ✉️ Email
                        </a>
                        {!isHired && (
                          <button onClick={() => handleHireStudent(app)}
                            className="flex-1 flex items-center justify-center gap-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 transition">
                            ✅ Hire
                          </button>
                        )}
                      </div>
                      {!isHired && (
                        <p className="text-amber-600 text-xs mt-2">Verify the student's ID in person before they start work.</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Active Hires Section */}
          {activeHires.length > 0 && (
            <div>
              <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">Active Hires 🏆</h3>
              <div className="flex flex-col gap-2">
                {activeHires.map((hire) => {
                  const contractEnd = hire.contractEnd?.toDate?.() || new Date(hire.contractEnd)
                  const daysLeft = Math.ceil((contractEnd - new Date()) / (1000 * 60 * 60 * 24))
                  const isExpiringSoon = daysLeft <= 14
                  const isExpired = daysLeft < 0
                  return (
                    <div key={hire.id} className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white text-sm font-bold">
                          {hire.studentEmail?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-gray-900 font-semibold text-sm">{hire.studentEmail}</p>
                          <p className="text-gray-400 text-xs">Contract ends {contractEnd.toLocaleDateString()}</p>
                        </div>
                      </div>
                      {isExpired ? (
                        <span className="bg-red-100 text-red-600 text-xs font-semibold px-3 py-1 rounded-full">Expired</span>
                      ) : isExpiringSoon ? (
                        <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1 rounded-full">⚠️ {daysLeft} days left</span>
                      ) : (
                        <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">✅ {daysLeft} days left</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    )
  }

  // Rate Employer Page
  if (page === "rateEmployer") {
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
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
                {realJobs.map((job) => (
                  <option key={job.id} value={job.title}>{job.title} — {job.location}</option>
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
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">Submit Rating</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Rate Student Page
  if (page === "rateStudent") {
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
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
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">Submit Rating</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Post a Job
  if (page === "postJob") {
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => setPage("employerDashboard")}>Back to dashboard</span>
        </nav>
        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-lg bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Post a New Job</h2>
            <p className="text-gray-500 text-sm mb-6">Fill in the details and students will see it immediately</p>
            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Job Title</label>
              <input type="text" placeholder="e.g. Night Shift Cashier" value={jobForm.title} onChange={(e) => setJobForm({...jobForm, title: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Job Description</label>
              <textarea placeholder="Describe the role, responsibilities and requirements..." rows={3} value={jobForm.description} onChange={(e) => setJobForm({...jobForm, description: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm resize-none" />
            </div>
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Location</label>
              <select value={jobForm.location} onChange={(e) => setJobForm({...jobForm, location: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select location</option>
                <option value="Gaborone">Gaborone</option>
                <option value="Palapye">Palapye</option>
                <option value="Francistown">Francistown</option>
                <option value="Maun">Maun</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Shift Type</label>
              <select value={jobForm.shiftType} onChange={(e) => setJobForm({...jobForm, shiftType: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm">
                <option value="">Select shift type</option>
                <option value="Night Shift">Night Shift</option>
                <option value="Weekend Only">Weekend Only</option>
                <option value="Evenings">Evenings</option>
                <option value="Flexible">Flexible</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Shift Hours</label>
              <input type="text" placeholder="e.g. 10PM - 6AM or Sat & Sun 5PM - 11PM" value={jobForm.shiftHours} onChange={(e) => setJobForm({...jobForm, shiftHours: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Number of Students Needed</label>
              <input type="number" placeholder="e.g. 2" min="1" value={jobForm.studentsNeeded} onChange={(e) => setJobForm({...jobForm, studentsNeeded: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>
            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Contact Number</label>
              <input type="tel" placeholder="+267 7X XXX XXX" value={jobForm.contact} onChange={(e) => setJobForm({...jobForm, contact: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-blue-400 text-sm" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setPage("employerDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
              <button onClick={handlePostJob} disabled={loading} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50">{loading ? "Posting..." : "Post Job"}</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

   // Employer Dashboard
  if (page === "employerDashboard") {
    const currentEmployer = employers.find(employer => employer.uid === user?.uid)
    const employerVerificationStatus = currentEmployer?.verificationStatus || "pending"
    const employerJobCount = realJobs.filter(job => job.employerUid === user?.uid).length

    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-blue-600" onClick={handleSignOut}>Sign out</span>
        </nav>

        <div className="px-4 sm:px-8 pt-6 pb-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-1">Your jobs</h2>
            <p className="text-gray-500 text-sm">Manage your job listings and applicants</p>
          </div>
          <button onClick={() => setPage("postJob")} className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">+ Post a Job</button>
        </div>

        {employerVerificationStatus === "pending" && (
          <div className="mx-4 sm:mx-8 mb-4 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            <p className="font-semibold mb-1">Your company is awaiting verification.</p>
            <p>Students can see your approved jobs, but they will see a “Verification pending” tag until your company is verified.</p>
          </div>
        )}
        {employerVerificationStatus === "rejected" && (
          <div className="mx-4 sm:mx-8 mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold mb-1">Your company verification was not approved.</p>
            <p>Please review your submitted company details and contact UniHire support for assistance.</p>
          </div>
        )}

        {employerJobCount >= 4 && (
        <div className="px-4 sm:px-8 pb-4 flex gap-4 flex-wrap items-center">
          <input
            type="text"
            placeholder="Search listings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-blue-400 text-sm w-56"
          />
          <select
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-blue-400">
            <option value="">All Locations</option>
            <option value="Gaborone">Gaborone</option>
            <option value="Palapye">Palapye</option>
            <option value="Francistown">Francistown</option>
            <option value="Maun">Maun</option>
          </select>
          <select
            value={filterShift}
            onChange={(e) => setFilterShift(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm focus:outline-none focus:border-blue-400">
            <option value="">All Shifts</option>
            <option value="Night Shift">Night Shift</option>
            <option value="Weekend Only">Weekend</option>
            <option value="Evenings">Evening</option>
            <option value="Flexible">Flexible</option>
          </select>
          {(searchQuery || filterLocation || filterShift) && (
            <button
              onClick={() => { setSearchQuery(""); setFilterLocation(""); setFilterShift("") }}
              className="px-3 py-2 rounded-lg border border-red-200 text-red-500 text-sm hover:bg-red-50 transition">
              Clear filters
            </button>
          )}
          <div className="ml-auto hidden sm:flex gap-2">
            <button onClick={() => setView("grid")} className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "grid" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-600 border-gray-300"}`}>⊞ Grid</button>
            <button onClick={() => setView("list")} className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${view === "list" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-600 border-gray-300"}`}>☰ List</button>
          </div>
        </div>
        )}

        <div className="px-4 sm:px-8 pb-12">
          {filteredEmployerJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="text-5xl mb-4">📋</div>
              <h3 className="text-gray-700 font-semibold text-lg mb-2">
                {searchQuery || filterLocation || filterShift ? "No listings match your search" : "No active listings yet"}
              </h3>
              <p className="text-gray-400 text-sm mb-6">
                {searchQuery || filterLocation || filterShift ? "Try adjusting your filters" : "Post your first job and start connecting with verified university students"}
              </p>
              {!searchQuery && !filterLocation && !filterShift && (
                <button onClick={() => setPage("postJob")} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">+ Post your first job</button>
              )}
            </div>
          ) : (
            <>
              {view === "grid" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredEmployerJobs.map((job) => (
                    <div key={job.id} className="bg-white rounded-lg p-4 border border-gray-200 hover:border-blue-400 hover:shadow-sm transition">
                      <h3 className="text-gray-900 font-semibold text-sm mb-1">{job.title}</h3>
                      <div className="mb-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${job.status === "approved" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {job.status === "approved" ? "Live" : "Pending review"}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs mb-1">📍 {job.location}</p>
                      <p className="text-gray-500 text-xs mb-1">🕐 {job.shiftHours}</p>
                      <div className="flex items-center gap-1 mb-3">
                        <p className="text-gray-500 text-xs">👥 {getHireCount(job.id)}/{job.studentsNeeded || "?"} hired</p>
                        {isJobFilled(job) && (
                          <span className="bg-red-100 text-red-500 text-xs px-2 py-0.5 rounded-full">Filled</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleViewApplicants(job.id)} className="flex-1 bg-gray-100 text-gray-600 py-1.5 rounded-lg text-xs font-medium hover:bg-gray-200 transition">View Applicants</button>
                        <button onClick={() => handleRemoveJob(job.id)} className="flex-1 bg-red-50 text-red-500 py-1.5 rounded-lg text-xs font-medium hover:bg-red-100 transition">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {view === "list" && (
                <div className="flex flex-col gap-2">
                  {filteredEmployerJobs.map((job) => (
                    <div key={job.id} className="bg-white rounded-lg px-5 py-3 border border-gray-200 hover:border-blue-400 hover:shadow-sm transition flex items-center justify-between">
                      <div>
                        <h3 className="text-gray-900 font-semibold text-sm">{job.title}</h3>
                        <div className="my-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${job.status === "approved" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                            {job.status === "approved" ? "Live" : "Pending review"}
                          </span>
                        </div>
                        <p className="text-gray-500 text-xs">📍 {job.location} &nbsp;🕐 {job.shiftHours}</p>
                        <p className="text-gray-500 text-xs">👥 {getHireCount(job.id)}/{job.studentsNeeded || "?"} hired {isJobFilled(job) && "— Filled"}</p>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <button onClick={() => handleViewApplicants(job.id)} className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-gray-200 transition whitespace-nowrap">View Applicants</button>
                        <button onClick={() => handleRemoveJob(job.id)} className="bg-red-50 text-red-500 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-100 transition">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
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
            <span className="text-xl font-extrabold tracking-tight text-green-400 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-white">Hire</span></span>
            <span className="text-sm text-white cursor-pointer hover:text-green-400" onClick={() => setPage("home")}>Back to home</span>
          </nav>
          <div className="flex justify-center items-center px-6 py-12">
            <div className="w-full max-w-md rounded-xl p-8" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Create employer account</h2>
              <p className="text-gray-300 text-sm text-center mb-6">Post flexible shifts and hire verified university students</p>
              {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Name</label>
                <input type="text" placeholder="Enter your business name" value={employerForm.businessName} onChange={(e) => setEmployerForm({...employerForm, businessName: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Type</label>
                <select value={employerForm.businessType} onChange={(e) => setEmployerForm({...employerForm, businessType: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400">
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
                <select value={employerForm.location} onChange={(e) => setEmployerForm({...employerForm, location: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-400">
                  <option value="">Select location</option>
                  <option value="Gaborone">Gaborone</option>
                  <option value="Palapye">Palapye</option>
                  <option value="Francistown">Francistown</option>
                  <option value="Maun">Maun</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Business Email</label>
                <input type="email" placeholder="business@email.com" value={employerForm.email} onChange={(e) => setEmployerForm({...employerForm, email: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Phone Number</label>
                <input type="tel" placeholder="+267 7X XXX XXX" value={employerForm.phone} onChange={(e) => setEmployerForm({...employerForm, phone: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">CIPA Registration Number</label>
                <input type="text" placeholder="e.g. BW00001234567" value={employerForm.cipaNumber} onChange={(e) => setEmployerForm({...employerForm, cipaNumber: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Physical Business Address</label>
                <input type="text" placeholder="e.g. Plot 123, Main Mall, Palapye" value={employerForm.address} onChange={(e) => setEmployerForm({...employerForm, address: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="mb-6">
                <label className="text-white text-sm mb-1 block">Password</label>
                <input type="password" placeholder="Create a password" value={employerForm.password} onChange={(e) => setEmployerForm({...employerForm, password: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-blue-400" />
              </div>
              <label className="flex items-start gap-2 text-xs text-gray-300 mb-4 cursor-pointer">
                <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5" />
                <span>
                  I am 18 or older and agree to the{" "}
                  <span className="text-green-400 underline" onClick={(e) => { e.preventDefault(); setLegalFrom("employerSignup"); setPage("terms") }}>Terms of Service</span>
                  {" "}and{" "}
                  <span className="text-green-400 underline" onClick={(e) => { e.preventDefault(); setLegalFrom("employerSignup"); setPage("privacy") }}>Privacy Policy</span>.
                </span>
              </label>
              <button onClick={handleEmployerSignup} disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50">
                {loading ? "Creating account..." : "Create employer account"}
              </button>
              <p className="text-center text-gray-300 text-sm mt-4">
                Already have an account?{" "}
                <span onClick={() => setPage("signIn")} className="text-blue-400 cursor-pointer hover:underline">Sign in</span>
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
            <span className="text-xl font-extrabold tracking-tight text-green-400 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-white">Hire</span></span>
            <span className="text-sm text-white cursor-pointer hover:text-green-400" onClick={() => setPage("home")}>Back to home</span>
          </nav>
          <div className="flex justify-center items-center px-6 py-12">
            <div className="w-full max-w-md rounded-xl p-8" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Create student account</h2>
              <p className="text-gray-200 text-sm text-center mb-6">Join UniHire and find flexible jobs around your classes</p>
              {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Full Name</label>
                <input type="text" placeholder="Enter your full name" value={studentForm.fullName} onChange={(e) => setStudentForm({...studentForm, fullName: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-600 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">University</label>
                <select value={studentForm.university} onChange={(e) => setStudentForm({...studentForm, university: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400">
                  <option value="">Select your university</option>
                  <option value="ub">University of Botswana (UB)</option>
                  <option value="biust">BIUST</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Student Number</label>
                <input type="text" placeholder="Enter your student number" value={studentForm.studentNumber} onChange={(e) => setStudentForm({...studentForm, studentNumber: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-600 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">University Email</label>
                <input type="email" placeholder="e.g. 202200000@ub.ac.bw" value={studentForm.email} onChange={(e) => setStudentForm({...studentForm, email: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-600 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <div className="mb-6">
                <label className="text-white text-sm mb-1 block">Password</label>
                <input type="password" placeholder="Create a password" value={studentForm.password} onChange={(e) => setStudentForm({...studentForm, password: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-600 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <label className="flex items-start gap-2 text-xs text-gray-300 mb-4 cursor-pointer">
                <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5" />
                <span>
                  I am 18 or older and agree to the{" "}
                  <span className="text-green-400 underline" onClick={(e) => { e.preventDefault(); setLegalFrom("studentSignup"); setPage("terms") }}>Terms of Service</span>
                  {" "}and{" "}
                  <span className="text-green-400 underline" onClick={(e) => { e.preventDefault(); setLegalFrom("studentSignup"); setPage("privacy") }}>Privacy Policy</span>.
                </span>
              </label>
              <button onClick={handleStudentSignup} disabled={loading} className="w-full bg-green-500 text-white py-2 rounded-lg font-medium hover:bg-green-600 transition disabled:opacity-50">
                {loading ? "Creating account..." : "Create account"}
              </button>
              <p className="text-center text-gray-300 text-sm mt-4">
                Already have an account?{" "}
                <span onClick={() => setPage("signIn")} className="text-green-400 cursor-pointer hover:underline">Sign in</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Sign In Page
  if (page === "signIn") {
    return (
      <div className="min-h-screen font-sans" style={{backgroundImage: "url('/student.jpeg')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed"}}>
        <div style={{backgroundColor: "rgba(0,0,0,0.7)", minHeight: "100vh"}}>
          <nav className="flex justify-between items-center px-8 py-4 bg-transparent border-b border-gray-600">
            <span className="text-xl font-extrabold tracking-tight text-green-400 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-white">Hire</span></span>
            <span className="text-sm text-white cursor-pointer hover:text-green-400" onClick={() => setPage("home")}>Back to home</span>
          </nav>
          <div className="flex justify-center items-center px-6 py-12">
            <div className="w-full max-w-md rounded-xl p-8" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Sign in to UniHire</h2>
              <p className="text-gray-300 text-sm text-center mb-6">Welcome back</p>
              {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}
              <div className="mb-4">
                <label className="text-white text-sm mb-1 block">Email</label>
                <input type="email" placeholder="Enter your email" value={signInForm.email} onChange={(e) => setSignInForm({...signInForm, email: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <div className="mb-6">
                <label className="text-white text-sm mb-1 block">Password</label>
                <input type="password" placeholder="Enter your password" value={signInForm.password} onChange={(e) => setSignInForm({...signInForm, password: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-500 border border-gray-300 focus:outline-none focus:border-green-400" />
              </div>
              <button onClick={handleSignIn} disabled={loading} className="w-full bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition disabled:opacity-50">
                {loading ? "Signing in..." : "Sign in"}
              </button>
              <p className="text-center text-gray-300 text-sm mt-4">
                Don't have an account?{" "}
                <span onClick={() => setPage("home")} className="text-green-400 cursor-pointer hover:underline">Sign up</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Apply Job Page
  if (page === "applyJob") {
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("studentDashboard")}>Back to jobs</span>
        </nav>

        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-lg bg-white rounded-xl p-8 border border-gray-200 shadow-sm">

            {/* Job Info */}
            <div className="bg-green-50 rounded-lg p-4 mb-6 border border-green-200">
              <h3 className="text-green-800 font-semibold text-sm">Applying for</h3>
              <p className="text-gray-900 font-bold text-lg">{selectedJob?.title}</p>
              <p className="text-gray-500 text-xs">📍 {selectedJob?.location} &nbsp;🕐 {selectedJob?.shiftHours}</p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <p className="text-yellow-800 font-semibold text-xs mb-1">⚠️ Stay safe</p>
              <p className="text-yellow-700 text-xs leading-relaxed">
                UniHire reviews employers before jobs go live, but always meet your employer in a public place first. Never pay money to get a job. Never share your bank details or ID. If something feels wrong, stop and contact us immediately.
              </p>
            </div>

            {selectedJob && !isEmployerVerified(selectedJob) && (
              <div className="bg-orange-50 border border-orange-300 rounded-lg p-4 mb-6">
                <p className="text-orange-800 font-semibold text-xs mb-1">This employer is not yet verified</p>
                <p className="text-orange-700 text-xs leading-relaxed">
                  UniHire has reviewed this job listing but has not yet verified the business itself. Take extra care: meet in a public place, tell a friend where you are going, and never pay or share ID or bank details.
                </p>
              </div>
            )}

            <h2 className="text-xl font-bold text-gray-800 mb-1">Your Application</h2>
            <p className="text-gray-500 text-sm mb-6">Help the employer know why you are the right fit</p>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Years of Experience</label>
              <select value={applyForm.experience}
                onChange={(e) => setApplyForm({...applyForm, experience: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select experience level</option>
                <option value="No experience">No experience — first job</option>
                <option value="Less than 1 year">Less than 1 year</option>
                <option value="1-2 years">1 to 2 years</option>
                <option value="2-3 years">2 to 3 years</option>
                <option value="3+ years">3 or more years</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Relevant Skills</label>
              <input type="text" placeholder="e.g. Cashier, cooking"
                value={applyForm.skills}
                onChange={(e) => setApplyForm({...applyForm, skills: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Availability</label>
              <select value={applyForm.availability}
                onChange={(e) => setApplyForm({...applyForm, availability: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select your availability</option>
                <option value="Weekdays evenings only">Weekdays evenings only</option>
                <option value="Weekends only">Weekends only</option>
                <option value="Night shifts only">Night shifts only</option>
                <option value="Weekdays and weekends">Weekdays and weekends</option>
                <option value="Flexible">Fully flexible</option>
              </select>
            </div>
            
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Date of Birth</label>
              <input type="date"
                max={new Date().toISOString().split("T")[0]}
                value={applyForm.dateOfBirth}
                onChange={(e) => setApplyForm({...applyForm, dateOfBirth: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
              <p className="text-gray-400 text-xs mt-1">You must be 18 or older. Employers see your age, not your date of birth.</p>
            </div>

            <div className="mb-4">
  <label className="text-gray-700 text-sm mb-1 block font-medium">WhatsApp Number</label>
  <input type="tel" placeholder="+267 7X XXX XXX"
    value={applyForm.whatsapp}
    onChange={(e) => setApplyForm({...applyForm, whatsapp: e.target.value})}
    className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
</div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Course / Field of Study</label>
              <input type="text" placeholder="e.g. Business Admin"
                value={applyForm.course}
                onChange={(e) => setApplyForm({...applyForm, course: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
            </div>

            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Cover Note</label>
              <textarea placeholder="Tell the employer why you want this job and what makes you a good fit..."
                rows={4}
                value={applyForm.coverNote}
                onChange={(e) => setApplyForm({...applyForm, coverNote: e.target.value})}
                className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm resize-none" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2.5 px-4 rounded-xl text-sm font-semibold hover:bg-gray-200 transition active:scale-95">
                Cancel
              </button>
              <button onClick={handleSubmitApplication} disabled={loading} className="flex-1 bg-green-600 text-white py-2.5 px-4 rounded-xl text-sm font-semibold whitespace-nowrap hover:bg-green-700 transition active:scale-95 disabled:opacity-50">
                {loading ? "Submitting..." : "Submit Application"}
              </button>
            </div>

          </div>
        </div>
      </div>
    )
  }

   // Student Profile Page
  if (page === "studentProfile") {

    // Show saved profile as bio
    if (savedProfile && !editingProfile) {
      return (
        <div className="min-h-screen font-sans bg-gray-50">
          <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
            <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
            <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("studentDashboard")}>Back to jobs</span>
          </nav>

          <div className="flex justify-center px-6 py-10">
            <div className="w-full max-w-lg bg-white rounded-xl p-8 border border-gray-200 shadow-sm">

              <div className="flex flex-col sm:flex-row sm:justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 capitalize">{savedProfile.fullName}</h2>
                  <p className="text-green-600 text-sm capitalize">{savedProfile.course} — {savedProfile.yearOfStudy}</p>
                  <p className="text-gray-500 text-xs mt-1">{savedProfile.university === "ub" ? "University of Botswana" : "BIUST"}</p>
                </div>
                <button onClick={() => setEditingProfile(true)} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">
                  Edit Profile
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-gray-400 text-xs mb-1">Nationality</p>
                  <p className="text-gray-900 text-sm font-medium">{savedProfile.nationality || "Not set"}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-gray-400 text-xs mb-1">Student Number</p>
                  <p className="text-gray-900 text-sm font-medium">{savedProfile.studentNumber || "Not set"}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-gray-400 text-xs mb-1">Availability</p>
                  <p className="text-gray-900 text-sm font-medium">{savedProfile.availability || "Not set"}</p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-xs mb-1">Skills</p>
                <p className="text-gray-900 text-sm">{savedProfile.skills || "Not set"}</p>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-xs mb-1">About Me</p>
                <p className="text-gray-700 text-sm leading-relaxed">{savedProfile.bio || "Not set"}</p>
              </div>

            </div>
          </div>
        </div>
      )
    }

    // Show edit form
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("studentDashboard")}>Back to jobs</span>
        </nav>

        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-lg bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">My Profile 👤</h2>
            <p className="text-gray-500 text-sm mb-6">Complete your profile so employers can find and hire you easily</p>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Full Name</label>
              <input type="text" placeholder="Enter your full name" value={profileForm.fullName} onChange={(e) => setProfileForm({...profileForm, fullName: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Nationality</label>
              <select value={profileForm.nationality} onChange={(e) => setProfileForm({...profileForm, nationality: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select nationality</option>
                <option value="Motswana">Motswana</option>
                <option value="Zimbabwean">Zimbabwean</option>
                <option value="South African">South African</option>
                <option value="Zambian">Zambian</option>
                <option value="Namibian">Namibian</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">University</label>
              <select value={profileForm.university} onChange={(e) => setProfileForm({...profileForm, university: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select university</option>
                <option value="ub">University of Botswana (UB)</option>
                <option value="biust">BIUST</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Student Number</label>
              <input type="text" placeholder="Enter your student number" value={profileForm.studentNumber} onChange={(e) => setProfileForm({...profileForm, studentNumber: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Course / Field of Study</label>
              <input type="text" placeholder="e.g. Business Administration, Computer Science" value={profileForm.course} onChange={(e) => setProfileForm({...profileForm, course: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm capitalize" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Year of Study</label>
              <select value={profileForm.yearOfStudy} onChange={(e) => setProfileForm({...profileForm, yearOfStudy: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select year</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="5th Year">5th Year</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Skills</label>
              <input type="text" placeholder="e.g. Customer service, cashier, cooking, security" value={profileForm.skills} onChange={(e) => setProfileForm({...profileForm, skills: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm" />
            </div>

            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Availability</label>
              <select value={profileForm.availability} onChange={(e) => setProfileForm({...profileForm, availability: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 focus:outline-none focus:border-green-400 text-sm">
                <option value="">Select availability</option>
                <option value="Weekdays evenings only">Weekdays evenings only</option>
                <option value="Weekends only">Weekends only</option>
                <option value="Night shifts only">Night shifts only</option>
                <option value="Weekdays and weekends">Weekdays and weekends</option>
                <option value="Flexible">Fully flexible</option>
              </select>
            </div>

            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">About Me</label>
              <textarea placeholder="Tell employers a little about yourself..." rows={3} value={profileForm.bio} onChange={(e) => setProfileForm({...profileForm, bio: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:border-green-400 text-sm resize-none" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => { setEditingProfile(false); setPage("studentDashboard") }} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
              <button onClick={handleSaveProfile} disabled={loading} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition disabled:opacity-50">
                {loading ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Admin Dashboard
  if (page === "adminDashboard") {
    const pendingJobs = realJobs.filter(job => job.status === "pending" || !job.status)
    const approvedJobs = realJobs.filter(job => job.status === "approved")

    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600">Uni<span className="text-gray-900">Hire</span> <span className="text-purple-600">Admin</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-purple-600" onClick={handleSignOut}>Sign out</span>
        </nav>

        <div className="px-4 sm:px-8 pt-6 pb-3">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Admin Dashboard 🛡️</h2>
          <p className="text-gray-500 text-sm">Verify companies and approve job listings before they go live</p>
          {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
        </div>

        <div className="px-4 sm:px-8 pb-6 flex gap-4">
          <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
            <p className="text-2xl font-bold text-yellow-500">{pendingJobs.length}</p>
            <p className="text-gray-400 text-xs mt-1">Pending Review</p>
          </div>
          <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
            <p className="text-2xl font-bold text-green-600">{approvedJobs.length}</p>
            <p className="text-gray-400 text-xs mt-1">Approved</p>
          </div>
          <div className="bg-white rounded-xl px-6 py-4 border border-gray-200 flex-1 text-center">
            <p className="text-2xl font-bold text-gray-900">{realJobs.length}</p>
            <p className="text-gray-400 text-xs mt-1">Total Jobs</p>
          </div>
        </div>

        <div className="px-4 sm:px-8 pb-12">
          <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">
            Reports ({reports.filter(r => r.status === "open").length} open)
          </h3>
          <div className="flex flex-col gap-3 mb-8">
            {reports.filter(r => r.status === "open").length === 0 ? (
              <div className="bg-white rounded-xl p-6 border border-gray-200 text-center text-gray-500 text-sm">No open reports</div>
            ) : reports.filter(r => r.status === "open").map(report => (
              <div key={report.id} className="bg-white rounded-xl border border-red-200 p-5">
                <p className="text-gray-900 font-semibold text-sm">{report.jobTitle}</p>
                <p className="text-red-600 text-xs font-medium mb-2">{report.reason}</p>
                {report.details && <p className="text-gray-600 text-sm mb-3">{report.details}</p>}
                <p className="text-gray-400 text-xs mb-3">Employer UID: {report.employerUid}</p>
                <div className="flex gap-2">
                  <button onClick={() => handleResolveReport(report, true)} className="flex-1 bg-red-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-red-700">Remove job</button>
                  <button onClick={() => handleResolveReport(report, false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg text-xs font-semibold hover:bg-gray-200">Dismiss</button>
                </div>
              </div>
            ))}
          </div>
          <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">Company Verification</h3>
          <p className="text-gray-500 text-sm mb-4">Review company details and supporting evidence before marking a business as verified.</p>
          {(() => {
            const pendingCompanies = employers.filter(employer => !employer.verificationStatus || employer.verificationStatus === "pending")
            const verifiedCompanies = employers.filter(employer => employer.verificationStatus === "verified")
            const rejectedCompanies = employers.filter(employer => employer.verificationStatus === "rejected")
            return (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                  <div className="bg-white rounded-lg border border-yellow-200 p-4"><p className="text-2xl font-bold text-yellow-600">{pendingCompanies.length}</p><p className="text-xs text-gray-500">Pending companies</p></div>
                  <div className="bg-white rounded-lg border border-green-200 p-4"><p className="text-2xl font-bold text-green-600">{verifiedCompanies.length}</p><p className="text-xs text-gray-500">Verified companies</p></div>
                  <div className="bg-white rounded-lg border border-red-200 p-4"><p className="text-2xl font-bold text-red-500">{rejectedCompanies.length}</p><p className="text-xs text-gray-500">Rejected companies</p></div>
                </div>
                {pendingCompanies.length === 0 ? (
                  <div className="bg-white rounded-xl p-8 border border-gray-200 text-center mb-6"><p className="text-gray-500 text-sm">No companies are waiting for verification.</p></div>
                ) : (
                  <div className="flex flex-col gap-3 mb-6">
                    {pendingCompanies.map(employer => (
                      <div key={employer.id} className="bg-white rounded-xl border border-yellow-200 shadow-sm p-5">
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-2">
                              <h4 className="font-semibold text-gray-900">{employer.businessName || "Unnamed company"}</h4>
                              <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full">Pending verification</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                              <p className="text-gray-600"><span className="text-gray-400">Business type:</span> {employer.businessType || "Not provided"}</p>
                              <p className="text-gray-600"><span className="text-gray-400">Location:</span> {employer.location || "Not provided"}</p>
                              <p className="text-gray-600"><span className="text-gray-400">Email:</span> {employer.email || "Not provided"}</p>
                              <p className="text-gray-600"><span className="text-gray-400">Phone:</span> {employer.phone || "Not provided"}</p>
                              <p className="text-gray-600 md:col-span-2"><span className="text-gray-400">UID:</span> <span className="text-xs break-all">{employer.uid || "Not available"}</span></p>
                            </div>
                            <p className="text-amber-700 text-xs mt-3">Before approving, independently check the business identity and any registration documents provided. This version does not yet include document uploads.</p>
                          </div>
                          <div className="flex md:flex-col gap-2 md:min-w-32">
                            <button onClick={() => handleVerifyCompany(employer.id)} className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-green-700">✓ Verify</button>
                            <button onClick={() => handleRejectCompany(employer.id)} className="flex-1 bg-red-50 text-red-600 px-4 py-2 rounded-lg text-xs font-semibold hover:bg-red-100">Reject</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {verifiedCompanies.length > 0 && (
                  <div className="bg-white rounded-xl border border-green-200 p-4 mb-4">
                    <h4 className="font-semibold text-sm text-gray-800 mb-3">Verified companies</h4>
                    <div className="flex flex-col gap-2">
                      {verifiedCompanies.map(employer => (
                        <div key={employer.id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                          <div><p className="text-sm font-medium text-gray-900">{employer.businessName || "Unnamed company"}</p><p className="text-xs text-gray-500">{employer.email || "No email"} · {employer.location || "Location not provided"}</p></div>
                          <button onClick={() => handleRejectCompany(employer.id)} className="text-xs text-red-600 hover:underline">Revoke verification</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {rejectedCompanies.length > 0 && (
                  <div className="bg-white rounded-xl border border-red-200 p-4 mb-8">
                    <h4 className="font-semibold text-sm text-gray-800 mb-3">Rejected companies</h4>
                    <div className="flex flex-col gap-2">
                      {rejectedCompanies.map(employer => (
                        <div key={employer.id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                          <div><p className="text-sm font-medium text-gray-900">{employer.businessName || "Unnamed company"}</p><p className="text-xs text-gray-500">{employer.verificationReason || "No reason recorded"}</p></div>
                          <button onClick={() => handleVerifyCompany(employer.id)} className="text-xs text-green-700 hover:underline">Verify anyway</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )
          })()}

          <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">Pending Job Approval</h3>
          {pendingJobs.length === 0 ? (
            <div className="bg-white rounded-xl p-12 border border-gray-200 text-center mb-6">
              <div className="text-4xl mb-3">✅</div>
              <p className="text-gray-500 text-sm">No jobs pending review</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 mb-8">
              {pendingJobs.map(job => (
                <div key={job.id} className="bg-white rounded-xl border border-yellow-200 shadow-sm overflow-hidden">
                  <div className="bg-yellow-50 px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-gray-900 font-semibold text-sm">{job.title}</p>
                      <p className="text-gray-400 text-xs">📍 {job.location} &nbsp;🕐 {job.shiftHours}</p>
                    </div>
                    <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1 rounded-full">⏳ Pending</span>
                  </div>
                  <div className="px-6 py-4">
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div>
                        <p className="text-gray-400 text-xs">Shift Type</p>
                        <p className="text-gray-800 text-sm font-medium">{job.shiftType || "Not specified"}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs">Students Needed</p>
                        <p className="text-gray-800 text-sm font-medium">{job.studentsNeeded || "Not specified"}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs">Contact</p>
                        <p className="text-gray-800 text-sm font-medium">{job.contact || "Not specified"}</p>
                      </div>
                      {(() => {
                        const emp = employers.find(e => e.uid === job.employerUid)
                        return (
                          <div className="col-span-2 bg-blue-50 rounded-lg px-4 py-3">
                            <p className="text-blue-400 text-xs mb-1 font-medium">EMPLOYER DETAILS</p>
                            <p className="text-gray-800 text-sm font-medium">{emp?.businessName || "Unknown"}</p>
                            <p className="text-gray-600 text-xs">CIPA: {emp?.cipaNumber || "Not provided"}</p>
                            <p className="text-gray-600 text-xs">Address: {emp?.address || "Not provided"}</p>
                            <p className="text-gray-600 text-xs">Phone: {emp?.phone || "Not provided"}</p>
                          </div>
                        )
                      })() }
                    </div>
                    {job.description && (
                      <div className="bg-gray-50 rounded-lg px-4 py-3 mb-4">
                        <p className="text-gray-400 text-xs mb-1">Description</p>
                        <p className="text-gray-700 text-sm">{job.description}</p>
                      </div>
                    )}
                    <div className="flex gap-2 pt-2 border-t border-gray-100">
                      <button onClick={() => handleApproveJob(job.id)} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-green-700 transition">✅ Approve</button>
                      <button onClick={() => handleRejectJob(job.id)} className="flex-1 bg-red-50 text-red-500 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition">❌ Reject</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-gray-700 font-semibold text-sm mb-3 uppercase tracking-wide">Approved Jobs</h3>
          <div className="flex flex-col gap-2">
            {approvedJobs.map(job => (
              <div key={job.id} className="bg-white rounded-lg px-5 py-3 border border-green-200 flex items-center justify-between">
                <div>
                  <p className="text-gray-900 font-semibold text-sm">{job.title}</p>
                  <p className="text-gray-500 text-xs">📍 {job.location} &nbsp;🕐 {job.shiftHours}</p>
                </div>
                <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">✅ Live</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Report Job Page
  if (page === "reportJob") {
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage("studentDashboard")}>Back to jobs</span>
        </nav>
        <div className="flex justify-center px-6 py-10">
          <div className="w-full max-w-md bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Report this job</h2>
            <p className="text-gray-500 text-sm mb-2">{reportingJob?.title} · {getEmployerForJob(reportingJob || {})?.businessName || "Employer"}</p>
            <p className="text-gray-400 text-xs mb-6">If you are in immediate danger, contact the Botswana Police Service on 999 first.</p>
            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
            <div className="mb-4">
              <label className="text-gray-700 text-sm mb-1 block font-medium">Reason</label>
              <select value={reportForm.reason} onChange={(e) => setReportForm({...reportForm, reason: e.target.value})} className="w-full px-4 py-2 rounded-lg text-gray-900 border border-gray-300 text-sm">
                <option value="">Select a reason</option>
                <option value="Asked me to pay money">Asked me to pay money</option>
                <option value="Asked for ID or bank details">Asked for ID or bank details</option>
                <option value="Fake or misleading job">Fake or misleading job</option>
                <option value="Unsafe or suspicious">Unsafe or suspicious</option>
                <option value="Did not pay me">Did not pay me</option>
                <option value="Harassment or discrimination">Harassment or discrimination</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="mb-6">
              <label className="text-gray-700 text-sm mb-1 block font-medium">What happened?</label>
              <textarea rows={4} value={reportForm.details} onChange={(e) => setReportForm({...reportForm, details: e.target.value})} placeholder="Give as much detail as you can..." className="w-full px-4 py-2 rounded-lg text-gray-900 placeholder-gray-400 border border-gray-300 text-sm resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setPage("studentDashboard")} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200">Cancel</button>
              <button onClick={handleSubmitReport} disabled={loading} className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">{loading ? "Sending..." : "Send report"}</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Terms and Privacy pages
  if (page === "terms" || page === "privacy") {
    const terms = [
      ["1. About UniHire", "UniHire is a platform that connects university students in Botswana with employers offering part-time and flexible work. UniHire is not an employer, recruiter or payment provider. Any work arrangement is solely between the student and the employer."],
      ["2. Who can use UniHire", "You must be 18 or older and either a current university student (students) or a business operating in Botswana (employers). You must give accurate information and keep your password private."],
      ["3. Employers", "Employers must provide accurate business details, including their registration number and address. UniHire may review, approve, reject or remove any job listing or employer at its discretion. Verification means UniHire checked certain details. It is not a guarantee of the employer's conduct. Employers must follow Botswana employment law, including minimum wage, working hours and rules on employing young people. Employers must never ask students for money, identity documents or bank details as a condition of work."],
      ["4. Students", "Students are responsible for the information in their profile and applications. Meet employers in public places first, tell someone where you are going, and never pay to get a job."],
      ["5. Prohibited conduct", "No fake or misleading listings, trafficking or exploitation, discrimination, harassment, scams, or misuse of other users' information. Accounts that break these rules may be suspended or removed, and serious cases may be reported to the authorities."],
      ["6. Pay and contracts", "Pay, hours and conditions are agreed directly between student and employer. UniHire does not process payments or guarantee that any job will be offered, paid or completed."],
      ["7. Reports", "You can report listings or users you believe are unsafe or fraudulent. Contact [YOUR SUPPORT EMAIL]."],
      ["8. Liability", "UniHire is provided as is. To the extent allowed by law, UniHire is not liable for losses arising from dealings between users."],
      ["9. Changes and contact", "We may update these terms and will post the new version here. Questions: [YOUR SUPPORT EMAIL]."]
    ]
    const privacy = [
      ["1. Who we are", "UniHire, operated by [YOUR FULL NAME / BUSINESS NAME], [ADDRESS], Botswana. Contact: [YOUR SUPPORT EMAIL]."],
      ["2. What we collect", "Students: name, university, student number, email, and the details you choose to add (nationality, course, year of study, skills, availability, bio, WhatsApp number). When you apply for a job we ask for your date of birth to confirm you are 18 or older, and we store your age at the time of application, not your date of birth. Employers: business name and type, location, email, phone, registration number and address. Both: the jobs, applications and hiring records you create on UniHire."],
      ["3. What we do not collect", "We do not ask for national ID (Omang) or passport numbers, bank details or card details. Please never put these in your profile, applications or cover notes."],
      ["4. Why we use it", "To run your account, show your applications to employers, let employers decide whom to hire, review and verify employers, keep the platform safe, and contact you about your account."],
      ["5. Who can see it", "When a student applies to a job, that job's employer can see the application, including the student's email, WhatsApp number, age, course, skills and cover note. Other employers and students cannot. Students can see an employer's business name and verification status. UniHire's administrator can see all data in order to review listings and handle reports. We do not sell personal data."],
      ["6. Storage and security", "Data is stored with Google Firebase, with the database located in Johannesburg, South Africa. Access is restricted by account. No system is completely secure, so keep your password private."],
      ["7. How long we keep it", "We keep your data while your account is active. You can ask us to delete your account and personal data. We may keep limited records where needed for safety, disputes or legal reasons."],
      ["8. Your rights", "You can ask to see, correct or delete your personal data, and to withdraw consent, by contacting [YOUR SUPPORT EMAIL]. You may also complain to the relevant data protection authority in Botswana."],
      ["9. Changes", "We will post any changes to this policy on this page."]
    ]
    const isTerms = page === "terms"
    const sections = isTerms ? terms : privacy
    return (
      <div className="min-h-screen font-sans bg-gray-50">
        <nav className="sticky top-0 z-10 flex justify-between items-center px-4 sm:px-8 py-3 bg-white border-b border-gray-200 shadow-sm">
          <span className="text-xl font-extrabold tracking-tight text-green-600 cursor-pointer" onClick={() => setPage("home")}>Uni<span className="text-gray-900">Hire</span></span>
          <span className="text-sm text-gray-500 cursor-pointer hover:text-green-600" onClick={() => setPage(legalFrom)}>← Back</span>
        </nav>
        <div className="max-w-2xl mx-auto px-6 py-10">
          <div className="bg-white rounded-xl border border-gray-200 p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">{isTerms ? "Terms of Service" : "Privacy Policy"}</h1>
            <p className="text-gray-400 text-xs mb-6">Last updated: [DATE]</p>
            {sections.map(([heading, body]) => (
              <div key={heading} className="mb-5">
                <h2 className="text-gray-800 font-semibold text-sm mb-1">{heading}</h2>
                <p className="text-gray-600 text-sm leading-relaxed">{body}</p>
              </div>
            ))}
            <p className="text-sm text-gray-500 mt-6">
              {isTerms
                ? <span className="text-green-600 cursor-pointer hover:underline" onClick={() => setPage("privacy")}>Read the Privacy Policy →</span>
                : <span className="text-green-600 cursor-pointer hover:underline" onClick={() => setPage("terms")}>Read the Terms of Service →</span>}
            </p>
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
          <span className="text-xl font-extrabold tracking-tight text-green-400">Uni<span className="text-white">Hire</span></span>
          <span onClick={() => setPage("signIn")} className="text-sm text-white cursor-pointer hover:text-green-400">Sign in</span>
        </nav>
        <div className="text-center px-6 pt-16 pb-8">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-3">Find flexible work around your studies</h1>
          <p className="text-gray-300 text-base mb-10">UniHire connects Botswana university students with part-time jobs that fit their schedule</p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 px-4">
            <div onClick={() => setPage("studentSignup")} className="border border-gray-400 rounded-xl p-8 w-64 hover:border-green-400 transition cursor-pointer" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4 text-green-600 text-xl">🎓</div>
              <h2 className="text-lg font-medium text-white mb-2">I am a student</h2>
              <p className="text-sm text-white mb-6 leading-relaxed">Find part-time and night shift jobs near your campus that work around your classes</p>
              <button onClick={(e) => { e.stopPropagation(); setPage("studentSignup"); }} className="w-full bg-green-500 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-600 transition">Get started as student</button>
            </div>
            <div onClick={() => setPage("employerSignup")} className="border border-gray-400 rounded-xl p-8 w-64 hover:border-blue-400 transition cursor-pointer" style={{backgroundColor: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600 text-xl">🏪</div>
              <h2 className="text-lg font-medium text-white mb-2">I am an employer</h2>
              <p className="text-sm text-white mb-6 leading-relaxed">Post flexible shifts and connect with verified university students ready to work</p>
              <button onClick={(e) => { e.stopPropagation(); setPage("employerSignup"); }} className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">Get started as employer</button>
            </div>
          </div>
        </div>
        <div className="text-center py-4 text-sm text-gray-300">
          Already have an account?{" "}
          <span onClick={() => setPage("signIn")} className="text-green-400 font-medium cursor-pointer hover:underline">Sign in</span>
        </div>
        <div className="flex flex-wrap justify-center gap-6 px-8 py-6 border-t border-gray-600 mt-4">
          {["UB verified students", "BIUST verified students", "Flexible shifts only", "Free to join"].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-gray-300">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              {item}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-6 pb-8 text-xs text-gray-400">
          <span className="cursor-pointer hover:text-green-400" onClick={() => { setLegalFrom("home"); setPage("terms") }}>Terms of Service</span>
          <span className="cursor-pointer hover:text-green-400" onClick={() => { setLegalFrom("home"); setPage("privacy") }}>Privacy Policy</span>
        </div>
      </div>
    </div>
  )
}