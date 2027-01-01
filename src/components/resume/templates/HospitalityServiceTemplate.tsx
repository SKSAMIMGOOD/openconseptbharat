"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";
import { Mail, Phone, MapPin, Linkedin, Globe } from "lucide-react";

export interface TemplateProps {
  data: ResumeData;
}

export const HospitalityServiceTemplate: React.FC<TemplateProps> = ({ data }) => {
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
  if (personalInfo.phone) contactItems.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}`, icon: <Phone className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.email) contactItems.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}`, icon: <Mail className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.location) contactItems.push({ label: personalInfo.location, icon: <MapPin className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.linkedIn) contactItems.push({ label: "LinkedIn", url: personalInfo.linkedIn, icon: <Linkedin className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.portfolio) contactItems.push({ label: "Portfolio", url: personalInfo.portfolio, icon: <Globe className="w-3.5 h-3.5 text-brand-600" /> });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-8 sm:p-11 text-[13px] leading-relaxed select-text">
      {/* Approachable Ocean Blue Header */}
      <header className="border-l-4 border-brand-600 pl-4 pb-2 mb-6 flex items-start justify-between gap-6">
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

      {/* Guest Service / Career Summary */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Service Profile & Objective
          </h2>
          <p className="text-surface-800 leading-relaxed">{summary}</p>
        </section>
      )}

      {/* Customer Service & Hospitality Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2.5">
            Hospitality & Customer Service Experience
          </h2>
          <div className="space-y-3.5">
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
                  <ul className="list-disc pl-5 mt-1.5 space-y-1 text-surface-800">
                    {exp.responsibilities
                      .split("\n")
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .map((line, i) => (
                        <li key={i}>{line.replace(/^[•\-*]\s*/, "")}</li>
                      ))}
                  </ul>
                )}
                {exp.achievements && (
                  <p className="text-xs text-surface-700 mt-1">
                    <span className="font-semibold">Guest Impact:</span> {exp.achievements}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Communication, Interpersonal & Operational Skills */}
      {hasSkills && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Communication & Service Skills
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-brand-50/40 border border-brand-100/60 rounded-lg p-3">
            {skills.soft && skills.soft.length > 0 && (
              <div>
                <p className="text-xs font-bold text-brand-800 mb-1">Interpersonal & Guest Relations</p>
                <p className="text-surface-800">{skills.soft.join(" • ")}</p>
              </div>
            )}
            {skills.technical && skills.technical.length > 0 && (
              <div>
                <p className="text-xs font-bold text-brand-800 mb-1">Operations, POS & Systems</p>
                <p className="text-surface-800">{skills.technical.join(" • ")}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Languages (Prominent for Hospitality) */}
      {languages && languages.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Languages Spoken
          </h2>
          <div className="flex flex-wrap gap-2">
            {languages.map((l) => (
              <span
                key={l.id}
                className="px-2.5 py-1 rounded-md bg-brand-50 border border-brand-200 text-xs font-medium text-surface-800"
              >
                {l.language}
                {l.proficiency ? ` (${l.proficiency})` : ""}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Professional Training & Certifications */}
      {certifications && certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Professional Training & Certifications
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

      {/* Education */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Education & Qualifications
          </h2>
          <div className="space-y-2">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <span className="font-bold text-surface-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.institution && <span className="text-surface-600"> | {edu.institution}</span>}
                </div>
                {edu.graduationYear && (
                  <span className="text-xs text-surface-600 shrink-0">{edu.graduationYear}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Projects / Events & Awards */}
      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Events & Service Initiatives
          </h2>
          <div className="space-y-2">
            {projects.map((p) => (
              <div key={p.id}>
                <span className="font-semibold">{p.title}</span>
                {p.description && <p className="text-surface-800">{p.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {((awards && awards.length > 0) || (achievements && achievements.length > 0)) && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Service Awards & Recognition
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {awards.map((a) => (
              <li key={a.id}>
                <span className="font-semibold">{a.title}</span>
                {a.issuer ? ` — ${a.issuer}` : ""}
                {a.date ? ` (${a.date})` : ""}
              </li>
            ))}
            {achievements.map((ach) => (
              <li key={ach.id}>
                <span className="font-semibold">{ach.title}</span>
                {ach.description ? `: ${ach.description}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
