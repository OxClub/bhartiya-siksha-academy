import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, PlayCircle } from "lucide-react";
export default function CourseCard({ course }) {
  return <article className="course-card">
    <div className="course-art"><span className="course-chip">{course.grade}</span><BookOpen size={42}/><span className="art-orbit"/></div>
    <div className="course-body"><div className="eyebrow">{course.subject} · {course.level}</div><h3>{course.title}</h3><p>{course.description}</p><div className="course-meta"><span><PlayCircle size={15}/> {course.lessons} lessons</span><strong>{course.price === 0 ? "Free preview" : `₹${course.price}`}</strong></div><Link to={`/course/${course.id}`} className="text-link">Explore course <ArrowUpRight size={16}/></Link></div>
  </article>;
}
