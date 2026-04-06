import { useState, useEffect } from "react"
import Dashboard from "./pages/Dashboard"
import Recommendation from "./pages/Recommendation"
import Quiz from "./pages/Quiz"
import Login from "./pages/Login"
import Analytics from "./pages/Analytics"
import Onboarding from "./pages/Onboarding"

const API = "http://localhost:8000"

export default function App() {
  const [screen, setScreen]           = useState("login")
  const [studentId, setStudentId]     = useState(null)
  const [studentName, setStudentName] = useState("")
  const [appName, setAppName]         = useState(() => localStorage.getItem("rl_app_name") || "RL Tutor")
  const [recommendation, setRecommendation] = useState(null)
  const [quizData, setQuizData]       = useState(null)
  const [dark, setDark]               = useState(() => localStorage.getItem("rl_theme") !== "light")

  // Tutor is stored per-student so switching accounts gets fresh onboarding
  const [tutor, setTutor] = useState(null)

  useEffect(() => {
    document.body.setAttribute("data-theme", dark ? "dark" : "light")
    localStorage.setItem("rl_theme", dark ? "dark" : "light")
    document.title = appName
  }, [dark, appName])

  // Restore session on page load
  useEffect(() => {
    const sid  = localStorage.getItem("rl_student_id")
    const name = localStorage.getItem("rl_student_name")
    const an   = localStorage.getItem("rl_app_name")
    if (sid && name) {
      setStudentId(sid)
      setStudentName(name)
      if (an) setAppName(an)
      // Load tutor for this specific student
      const savedTutor = localStorage.getItem(`rl_tutor_${sid}`)
      if (savedTutor) {
        setTutor(JSON.parse(savedTutor))
        setScreen("dashboard")
      } else {
        // Returning user but no tutor set — show onboarding
        setScreen("onboarding")
      }
    }
  }, [])

  function handleLogin(id, name, an) {
    const fa = an || "RL Tutor"
    localStorage.setItem("rl_student_id",   id)
    localStorage.setItem("rl_student_name", name)
    localStorage.setItem("rl_app_name",     fa)
    setStudentId(id)
    setStudentName(name)
    setAppName(fa)

    // Check if this student already has a tutor saved
    const savedTutor = localStorage.getItem(`rl_tutor_${id}`)
    if (savedTutor) {
      setTutor(JSON.parse(savedTutor))
      setScreen("dashboard")
    } else {
      // New user — must go through onboarding
      setTutor(null)
      setScreen("onboarding")
    }
  }

  function handleOnboardingComplete(tutorData) {
    // Save tutor keyed to this specific student ID
    localStorage.setItem(`rl_tutor_${studentId}`, JSON.stringify(tutorData))
    setTutor(tutorData)
    setScreen("dashboard")
  }

  function handleLogout() {
    localStorage.removeItem("rl_student_id")
    localStorage.removeItem("rl_student_name")
    setStudentId(null)
    setStudentName("")
    setTutor(null)
    setRecommendation(null)
    setQuizData(null)
    setScreen("login")
  }

  const toggleDark = () => setDark(d => !d)
  const props = { dark, toggleDark, tutor }

  if (screen === "login")      return <Login api={API} onLogin={handleLogin} dark={dark} toggleDark={toggleDark}/>
  if (screen === "onboarding") return <Onboarding studentName={studentName} onComplete={handleOnboardingComplete}/>
  if (screen === "analytics")  return <Analytics api={API} studentId={studentId} onBack={() => setScreen("dashboard")} {...props}/>
  if (screen === "recommend")  return (
    <Recommendation api={API} studentId={studentId}
      recommendation={recommendation} setRecommendation={setRecommendation}
      onStartQuiz={d => { setQuizData(d); setScreen("quiz") }}
      onBack={() => setScreen("dashboard")} {...props}/>
  )
  if (screen === "quiz") return (
    <Quiz api={API} quizData={quizData}
      onDone={() => { setQuizData(null); setScreen("dashboard") }} {...props}/>
  )
  return (
    <Dashboard api={API} studentId={studentId} studentName={studentName}
      appName={appName} tutor={tutor}
      onRecommend={rec => { setRecommendation(rec); setScreen("recommend") }}
      onLogout={handleLogout}
      onAnalytics={() => setScreen("analytics")}
      onChangeTutor={() => setScreen("onboarding")}
      {...props}/>
  )
}