import React from "react";
import { Routes, Route, Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Atom, Award, BookOpen, CheckCircle2, ChevronRight, CirclePlay, Dna, GraduationCap, Headphones, Layers3, LibraryBig, Menu, Search, ShieldCheck, Sparkles, Target, Trophy, Users, Video } from "lucide-react";
import { Header, Footer } from "./components/Layout";
import CourseCard from "./components/CourseCard";
import { grades, exams, sampleCourses } from "./data/catalog";
import { supabase, backendReady } from "./lib/supabase";
import { useAuth } from "./lib/AuthContext";

function Home() {
  return <>
    <section className="hero"><div className="hero-glow glow-one"/><div className="hero-glow glow-two"/><div className="container hero-grid">
      <div className="hero-copy"><div className="pill"><Sparkles size={14}/> A smarter way to learn</div><h1>Build your future with <span>the power of learning.</span></h1><p className="hero-lead">Clear concepts. Structured courses. A stronger foundation for every ambitious learner.</p><div className="hero-actions"><Link className="btn btn-primary" to="/courses">Explore courses <ArrowRight size={18}/></Link><Link className="btn btn-ghost" to="/about">Discover the academy</Link></div><div className="hero-proof"><span><CheckCircle2/> Structured learning</span><span><CheckCircle2/> Learn at your pace</span></div></div>
      <div className="hero-visual"><div className="visual-card main-visual"><div className="visual-top"><span className="live-dot"/> YOUR LEARNING SPACE <span>•••</span></div><div className="visual-title">Today's learning plan</div><div className="progress-row"><span>Concept mastery</span><b>78%</b></div><div className="progress"><i style={{width:"78%"}}/></div><div className="visual-subgrid"><div><span className="mini-icon purple"><BookOpen/></span><b>Learn</b><small>Video lessons</small></div><div><span className="mini-icon gold"><Target/></span><b>Practice</b><small>Topic-wise tests</small></div><div><span className="mini-icon blue"><Trophy/></span><b>Improve</b><small>Track progress</small></div></div><div className="next-lesson"><span className="play-round"><CirclePlay/></span><span><b>Continue learning</b><small>Pick up where you left off</small></span><ChevronRight/></div></div><div className="float-tag float-a"><span className="float-icon"><Award/></span><span><b>Learn with purpose</b><small>One step at a time</small></span></div><div className="float-tag float-b"><span className="float-icon green"><GraduationCap/></span><span><b>Your goals matter</b><small>Make progress daily</small></span></div></div>
    </div><div className="container hero-bottom"><span>॥ विद्या ददाति विनयं ॥</span><span className="hero-bottom-line"/><span>KNOWLEDGE · DISCIPLINE · EXCELLENCE</span></div></section>
    <section className="section" id="classes"><div className="container"><div className="section-head"><div><div className="eyebrow">LEARNING PATHWAYS</div><h2>Find the right place to <span>begin.</span></h2><p>Explore structured learning for every stage of your academic journey.</p></div><Link to="/courses" className="text-link">View all courses <ArrowUpRight size={17}/></Link></div><div className="grade-grid">{grades.map((g,i)=><Link key={g.id} to={`/classes/${g.id}`} className={`grade-card grade-${g.color}`}><span className="grade-number">0{i+1}</span><span className="grade-icon"><BookOpen/></span><h3>{g.name}</h3><p>{g.subtitle}</p><span className="grade-arrow"><ArrowUpRight/></span></Link>)}</div></div></section>
    <section className="section section-soft" id="exams"><div className="container"><div className="section-head"><div><div className="eyebrow">GO BEYOND THE CLASSROOM</div><h2>Prepare for <span>what's next.</span></h2><p>Focused preparation pathways for competitive examinations.</p></div></div><div className="exam-grid">{exams.map((e,i)=><Link to={`/courses?track=${e.id}`} className={`exam-card exam-${i}`} key={e.id}><div className="exam-icon">{i===0?<Atom size={32}/>:<Dna size={32}/>}</div><div><h3>{e.name}</h3><p>{e.subtitle}</p><span className="text-link">Explore pathway <ArrowRight size={16}/></span></div><ArrowUpRight className="exam-arrow"/></Link>)}</div></div></section>
    <section className="section"><div className="container"><div className="section-head"><div><div className="eyebrow">FEATURED LEARNING</div><h2>Learn with <span>clarity.</span></h2><p>Start with a sample learning pathway and explore the platform.</p></div><Link to="/courses" className="text-link">Browse courses <ArrowUpRight size={17}/></Link></div><div className="course-grid">{sampleCourses.map(c=><CourseCard key={c.id} course={c}/>)}</div></div></section>
    <section className="cta-section"><div className="container cta-box"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Small steps today.<br/><span>Stronger possibilities tomorrow.</span></h2><p>Create your learner account and keep your learning journey organised.</p></div><Link className="btn btn-light" to="/signup">Create free account <ArrowRight size={18}/></Link></div></section>
  </>;
}

function Courses() {
  const [query,setQuery] = React.useState("");
  const list = sampleCourses.filter(c => `${c.title} ${c.subject} ${c.grade}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="page-main"><div className="container"><div className="page-heading"><div className="eyebrow">COURSE LIBRARY</div><h1>Explore all <span>courses.</span></h1><p>Choose a course and learn at your own pace.</p></div><div className="search-box"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search courses, subjects or classes..."/></div><div className="course-grid">{list.map(c=><CourseCard key={c.id} course={c}/>)}</div>{list.length===0&&<p className="empty-state">No matching sample courses. More courses can be added from the admin workflow.</p>}</div></main>;
}

function CourseDetail() {
  const {id}=useParams(); const course=sampleCourses.find(c=>c.id===id);
  if(!course) return <main className="page-main"><div className="container"><h1>Course not found</h1><Link to="/courses" className="text-link">Back to courses</Link></div></main>;
  return <main className="page-main"><div className="container detail-layout"><div><div className="eyebrow">{course.grade} · {course.subject}</div><h1>{course.title}</h1><p className="hero-lead">{course.description}</p><div className="detail-panel"><h3>What you'll explore</h3><p>Course chapters, lessons, notes, practice questions and assessments will appear here once the academy publishes the course content.</p><ul><li>Topic-wise learning modules</li><li>Lesson notes and resources</li><li>Practice and revision activities</li><li>Progress tracking after login</li></ul></div></div><aside className="detail-aside"><span className="course-chip">{course.level}</span><h2>{course.price===0?"Free preview":`₹${course.price}`}</h2><p>{course.lessons} planned lessons</p><Link className="btn btn-primary full-btn" to="/signup">Create account to continue</Link><small>Sample catalogue item. Replace with published course details before launch.</small></aside></div></main>;
}

function AuthPage({mode}) {
  const [email,setEmail]=React.useState(""); const [password,setPassword]=React.useState(""); const [name,setName]=React.useState(""); const [message,setMessage]=React.useState(""); const [busy,setBusy]=React.useState(false);
  const signup=mode==="signup";
  const submit=async e=>{e.preventDefault();setMessage("");if(!supabase){setMessage("Backend is not connected yet. Add Supabase URL and anon key to Netlify environment variables.");return;}setBusy(true);
    const result=signup ? await supabase.auth.signUp({email,password,options:{data:{full_name:name}}}) : await supabase.auth.signInWithPassword({email,password});
    setBusy(false);setMessage(result.error?.message || (signup?"Account created. Check your email if email confirmation is enabled.":"Login successful."));
  };
  return <main className="auth-wrap"><div className="auth-card"><div className="auth-symbol"><BookOpen/></div><div className="eyebrow">{signup?"JOIN THE ACADEMY":"WELCOME BACK"}</div><h1>{signup?"Create your account.":"Continue learning."}</h1><p>{signup?"Set up your learner profile to organise your courses and progress.":"Sign in to access your learner space."}</p><form onSubmit={submit}>{signup&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name"/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength="8" placeholder="At least 8 characters"/></label><button className="btn btn-primary full-btn" disabled={busy}>{busy?"Please wait":signup?"Create account":"Login"} <ArrowRight size={17}/></button></form>{message&&<div className="notice">{message}</div>}<div className="auth-switch">{signup?"Already have an account?":"New to the academy?"} <Link to={signup?"/login":"/signup"}>{signup?"Login":"Create account"}</Link></div><small>Use a password you do not use on other websites. Never share your password or verification codes.</small></div></main>;
}

function Dashboard() {
  const {user,signOut}=useAuth();
  if(!user) return <Navigate to="/login"/>;
  return <main className="page-main"><div className="container"><div className="page-heading"><div className="eyebrow">LEARNER SPACE</div><h1>Welcome to your <span>dashboard.</span></h1><p>{user.email}</p></div><div className="dashboard-grid">{[["My courses","Your enrolled learning"],["Learning progress","Continue your lessons"],["Purchases","View order history"],["Bookmarks","Saved lessons and notes"],["Tests & results","Your assessment history"],["Account settings","Manage your profile"]].map(([a,b])=><div className="dashboard-card" key={a}><span className="mini-icon purple"><Layers3/></span><h3>{a}</h3><p>{b}</p><span className="coming">Available as content is published</span></div>)}</div><button className="btn btn-ghost" onClick={signOut}>Sign out</button></div></main>;
}

const schoolSubjects = {
  "class-6": ["Mathematics","Science","English","Hindi","Social Science","Computer Science"],
  "class-7": ["Mathematics","Science","English","Hindi","Social Science","Computer Science"],
  "class-8": ["Mathematics","Science","English","Hindi","Social Science","Computer Science"],
  "class-9": ["Mathematics","Science","English","Hindi","Social Science","Computer Science"],
  "class-10": ["Mathematics","Science","English","Hindi","Social Science","Computer Science"],
  "class-11": ["Physics","Chemistry","Mathematics","Biology","English","Computer Science"],
  "class-12": ["Physics","Chemistry","Mathematics","Biology","English","Computer Science"]
};
function ClassPage() {
  const {id}=useParams(); const g=grades.find(x=>x.id===id); const subjects=schoolSubjects[id]||[];
  if(!g) return <Navigate to="/courses"/>;
  return <main className="page-main"><div className="container"><div className="page-heading"><div className="eyebrow">SCHOOL LEARNING · 50 TOPIC SLOTS PER SUBJECT</div><h1>{g.name} <span>Learning Hub</span></h1><p>{g.subtitle}. Select a subject to explore its structured topic library.</p></div><div className="grade-grid">{subjects.map((subject,index)=><Link className="grade-card" key={subject} to={`/learn/${id}/${encodeURIComponent(subject.toLowerCase().replaceAll(' ','-'))}/1`}><span className="grade-number">0{index+1}</span><span className="grade-icon"><BookOpen/></span><h3>{subject}</h3><p>50 topic pages planned</p><span className="grade-arrow"><ArrowUpRight/></span></Link>)}</div><div className="detail-panel"><h2>Expandable digital library</h2><p>The site uses reusable subject and topic routes, so lesson pages can be added without hand-coding a separate React page for every topic. Topic content, PDFs, videos and tests still need to be supplied and published before students can study them.</p></div></div></main>;
}
function LearningPage(){
  const {grade,subject,unit}=useParams(); const g=grades.find(x=>x.id===grade); const n=Math.max(1,Math.min(50,Number(unit)||1));
  if(!g || !schoolSubjects[grade]?.some(x=>x.toLowerCase().replaceAll(' ','-')===subject)) return <Navigate to="/courses"/>;
  const label=subject.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
  return <main className="page-main"><div className="container"><div className="eyebrow"><Link to={`/classes/${grade}`}>{g.name}</Link> · {label.toUpperCase()}</div><div className="page-heading"><h1>{label}: <span>Topic {n}</span></h1><p>Structured learning page for {g.name}.</p></div><div className="detail-panel"><h2>Learning content workspace</h2><p>This is a ready topic-page structure. The actual lesson text, notes, diagrams, video and practice questions must be added by the academy before this topic is published to students.</p><div className="topic-pager">{Array.from({length:50},(_,i)=>i+1).map(x=><Link key={x} className={x===n?"topic-number active":"topic-number"} to={`/learn/${grade}/${subject}/${x}`}>{x}</Link>)}</div></div></div></main>;
}

function StaticPage({title,children}) { return <main className="page-main"><div className="container narrow"><div className="eyebrow">BHARTIYA SIKSHA ACADEMY</div><h1>{title}</h1>{children}</div></main>; }

export default function App() {
  const {loading}=useAuth();
  if(loading) return <div className="loading-screen">Loading your learning space…</div>;
  return <><Header/><Routes>
    <Route path="/" element={<Home/>}/><Route path="/courses" element={<Courses/>}/><Route path="/course/:id" element={<CourseDetail/>}/>
    <Route path="/classes/:id" element={<ClassPage/>}/><Route path="/learn/:grade/:subject/:unit" element={<LearningPage/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route path="/dashboard" element={<Dashboard/>}/>
    <Route path="/about" element={<StaticPage title="Education with purpose."><p className="body-copy">Bhartiya Siksha Academy is dedicated to quality education, academic excellence and student success. Our aim is to help learners build strong concepts, confidence and a lifelong respect for knowledge.</p><p className="body-copy">॥ विद्या ददाति विनयं ॥</p></StaticPage>}/>
    <Route path="/contact" element={<StaticPage title="We're here to help."><p className="body-copy">Email: <a href="mailto:bhartiyasikshaacademy@gmail.com">bhartiyasikshaacademy@gmail.com</a></p><p className="body-copy">Phone: <a href="tel:+917982513144">+91 79825 13144</a> · <a href="tel:+918287879521">+91 82878 79521</a></p></StaticPage>}/>
    <Route path="/privacy" element={<StaticPage title="Privacy policy"><p className="body-copy">Publish a reviewed privacy policy before enabling student registrations. Collect only information needed to provide learning services. Add your final data retention, contact and grievance process before launch.</p></StaticPage>}/>
    <Route path="*" element={<StaticPage title="Page not found"><Link to="/">Return home</Link></StaticPage>}/>
  </Routes><Footer/></>;
}
