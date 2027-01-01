"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";
import { Mail, Phone, MapPin, Linkedin, Github, Globe } from "lucide-react";

export interface TemplateProps {
  data: ResumeData;
}

export const GraduateStarterTemplate: React.FC<TemplateProps> = ({ data }) => {
  const {
    personalInfo,
    summary,
    experiences,
    education,
    skills,
    projects,
    certifications,
    languages,
    awards,
    achievements,
  } = data;

  const contactItems: { label: string; url?: string; icon: React.ReactNode }[] = [];
  if (personalInfo.email) contactItems.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}`, icon: <Mail className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.phone) contactItems.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}`, icon: <Phone className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.location) contactItems.push({ label: personalInfo.location, icon: <MapPin className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.linkedIn) contactItems.push({ label: "LinkedIn", url: personalInfo.linkedIn, icon: <Linkedin className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.github) contactItems.push({ label: "GitHub", url: personalInfo.github, icon: <Github className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.portfolio) contactItems.push({ label: "Portfolio", url: personalInfo.portfolio, icon: <Globe className="w-3.5 h-3.5 text-brand-600" /> });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-8 sm:p-11 text-[13px] leading-relaxed select-text">
      {/* Fresh Modern Indigo Header */}
      <header className="border-b-2 border-brand-600 pb-4 mb-5 flex items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-surface-900">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm font-semibold text-brand-600 mt-0.5">
              {personalInfo.jobTitle}
            </p>
          )}
          {contactItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-surface-600 mt-2.5">
              {contactItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  {item.icon}
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline">
                      {item.label}
                    </a>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <TemplatePhoto personalInfo={personalInfo} />
      </header>

      {/* Career Objective */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Career Objective
          </h2>
          <p className="text-surface-800 leading-relaxed">{summary}</p>
        </section>
      )}

      {/* Education First (Designed for Fresh Graduates) */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2.5">
            Education & Academic Record
          </h2>
          <div className="space-y-2.5">
            {education.map((edu) => (
              <div key={edu.id} className="p-3 rounded-lg bg-brand-50/50 border border-brand-100/60">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-surface-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.graduationYear && (
                    <span className="text-xs font-semibold text-brand-700 shrink-0">
                      {edu.graduationYear}
                    </span>
                  )}
                </div>
                {edu.institution && <p className="text-xs text-surface-700 mt-0.5">{edu.institution}</p>}
                {edu.additionalDetails && (
                  <p className="text-xs text-surface-600 mt-1">{edu.additionalDetails}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Academic & Personal Projects */}
      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2.5">
            Academic & Capstone Projects
          </h2>
          <div className="space-y-3">
            {projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-surface-900">{proj.title}</span>
                  {proj.projectUrl && (
                    <a
                      href={proj.projectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-brand-600 hover:underline shrink-0"
                    >
                      View Project
                    </a>
                  )}
                </div>
                {proj.technologies && (
                  <p className="text-xs font-medium text-brand-700 mt-0.5">
                    Technologies: {proj.technologies}
                  </p>
                )}
                {proj.description && <p className="text-surface-800 mt-1">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Internships & Experience (Gracefully omitted if empty) */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2.5">
            Internships & Work Experience
          </h2>
          <div className="space-y-3">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-surface-900">{exp.jobTitle}</span>
                  <span className="text-xs text-surface-600 shrink-0">
                    {exp.startDate}
                    {(exp.startDate || exp.endDate || exp.current) && " – "}
                    {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                <p className="text-xs font-semibold text-brand-700">
                  {exp.company}
                  {exp.location ? ` • ${exp.location}` : ""}
                </p>
                {exp.responsibilities && (
                  <ul className="list-disc pl-5 mt-1 space-y-0.5 text-surface-800">
                    {exp.responsibilities
                      .split("\n")
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .map((line, i) => (
                        <li key={i}>{line.replace(/^[•\-*]\s*/, "")}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      {hasSkills && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Skills & Competencies
          </h2>
          <div className="space-y-1.5 text-surface-800">
            {skills.technical && skills.technical.length > 0 && (
              <p>
                <span className="font-semibold">Technical Skills:</span>{" "}
                {skills.technical.join(", ")}
              </p>
            )}
            {skills.soft && skills.soft.length > 0 && (
              <p>
                <span className="font-semibold">Soft Skills:</span>{" "}
                {skills.soft.join(", ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Certifications */}
      {certifications && certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Certifications & Courses
          </h2>
          <div className="space-y-1">
            {certifications.map((cert) => (
              <div key={cert.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <span className="font-semibold">{cert.name}</span>
                  {cert.issuer ? ` — ${cert.issuer}` : ""}
                </span>
                {cert.date && <span className="text-xs text-surface-600 shrink-0">{cert.date}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Achievements & Extracurriculars */}
      {((achievements && achievements.length > 0) || (awards && awards.length > 0)) && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Achievements & Extracurricular Activities
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {achievements.map((ach) => (
              <li key={ach.id}>
                <span className="font-semibold">{ach.title}</span>
                {ach.description ? `: ${ach.description}` : ""}
              </li>
            ))}
            {awards.map((a) => (
              <li key={a.id}>
                <span className="font-semibold">{a.title}</span>
                {a.issuer ? ` (${a.issuer})` : ""}
                {a.date ? ` — ${a.date}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Languages */}
      {languages && languages.length > 0 && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Languages
          </h2>
          <p className="text-surface-800">
            {languages
              .map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language))
              .join(" • ")}
          </p>
        </section>
      )}
    </div>
  );
};
