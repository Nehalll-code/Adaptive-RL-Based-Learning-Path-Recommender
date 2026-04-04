import { useState, useEffect } from "react"
import Dashboard from "./pages/Dashboard"
import Recommendation from "./pages/Recommendation"
import Quiz from "./pages/Quiz"
import Login from "./pages/Login"
import Analytics from "./pages/Analytics"

const API = "http://localhost:8000"

export default function App() {
  const [screen, setScreen]             = useState("login")
  const [studentId, setStudentId]       = useState(null)
  const [studentName, setStudentName]   = useState("")
  const [appName, setAppName]           = useState(()=>localStorage.getItem("rl_app_name")||"RL Tutor")
  const [recommendation, setRecommendation] = useState(null)
  const [quizData, setQuizData]         = useState(null)
  const [dark, setDark]                 = useState(()=>localStorage.getItem("rl_theme")!=="light")

  useEffect(()=>{
    document.body.setAttribute("data-theme", dark?"dark":"light")
    localStorage.setItem("rl_theme", dark?"dark":"light")
    document.title = appName
  },[dark,appName])

  useEffect(()=>{
    const sid  = localStorage.getItem("rl_student_id")
    const name = localStorage.getItem("rl_student_name")
    const an   = localStorage.getItem("rl_app_name")
    if(sid&&name){ setStudentId(sid); setStudentName(name); if(an)setAppName(an); setScreen("dashboard") }
  },[])

  function handleLogin(id,name,an){
    const fa = an||"RL Tutor"
    localStorage.setItem("rl_student_id",id)
    localStorage.setItem("rl_student_name",name)
    localStorage.setItem("rl_app_name",fa)
    setStudentId(id); setStudentName(name); setAppName(fa); setScreen("dashboard")
  }
  function handleLogout(){
    localStorage.removeItem("rl_student_id"); localStorage.removeItem("rl_student_name")
    setStudentId(null); setStudentName(""); setScreen("login")
  }
  const toggleDark=()=>setDark(d=>!d)
  const commonProps = {dark, toggleDark}

  if(screen==="login")    return <Login api={API} onLogin={handleLogin} {...commonProps}/>
  if(screen==="analytics")return <Analytics api={API} studentId={studentId} onBack={()=>setScreen("dashboard")} {...commonProps}/>
  if(screen==="recommend")return (
    <Recommendation api={API} studentId={studentId}
      recommendation={recommendation} setRecommendation={setRecommendation}
      onStartQuiz={d=>{setQuizData(d);setScreen("quiz")}}
      onBack={()=>setScreen("dashboard")} {...commonProps}/>
  )
  if(screen==="quiz")return (
    <Quiz api={API} quizData={quizData}
      onDone={()=>{setQuizData(null);setScreen("dashboard")}} {...commonProps}/>
  )
  return (
    <Dashboard api={API} studentId={studentId} studentName={studentName} appName={appName}
      onRecommend={rec=>{setRecommendation(rec);setScreen("recommend")}}
      onLogout={handleLogout}
      onAnalytics={()=>setScreen("analytics")}
      {...commonProps}/>
  )
}