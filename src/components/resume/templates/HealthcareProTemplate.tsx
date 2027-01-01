"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";
import { Mail, Phone, MapPin, Linkedin, Globe } from "lucide-react";

export interface TemplateProps {
  data: ResumeData;
}

export const HealthcareProTemplate: React.FC<TemplateProps> = ({ data }) => {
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
  if (personalInfo.email) contactItems.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}`, icon: <Mail className="w-3.5 h-3.5 text-teal-600" /> });
  if (personalInfo.phone) contactItems.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}`, icon: <Phone className="w-3.5 h-3.5 text-teal-600" /> });
  if (personalInfo.location) contactItems.push({ label: personalInfo.location, icon: <MapPin className="w-3.5 h-3.5 text-teal-600" /> });
  if (personalInfo.linkedIn) contactItems.push({ label: "LinkedIn", url: personalInfo.linkedIn, icon: <Linkedin className="w-3.5 h-3.5 text-teal-600" /> });
  if (personalInfo.portfolio) contactItems.push({ label: "Profile", url: personalInfo.portfolio, icon: <Globe className="w-3.5 h-3.5 text-teal-600" /> });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-8 sm:p-11 text-[13px] leading-relaxed select-text">
      {/* Clean Clinical Header */}
      <header className="border-b-2 border-teal-600 pb-4 mb-5 flex items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-surface-900">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm font-semibold text-teal-700 mt-0.5">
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

      {/* Clinical Summary */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Clinical Profile & Summary
          </h2>
          <p className="text-surface-800 leading-relaxed">{summary}</p>
        </section>
      )}

      {/* Prominent Licenses, Registrations & Certifications */}
      {certifications && certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Licenses, Registrations & Certifications
          </h2>
          <div className="space-y-1.5 bg-teal-50/40 border border-teal-100 rounded-md p-3">
            {certifications.map((cert) => (
              <div key={cert.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <span className="font-bold text-surface-900">{cert.name}</span>
                  {cert.issuer ? ` — ${cert.issuer}` : ""}
                </span>
                {cert.date && <span className="text-xs text-surface-600 shrink-0">{cert.date}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Medical & Clinical Qualifications (Education) */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Medical Education & Qualifications
          </h2>
          <div className="space-y-2.5">
            {education.map((edu) => (
              <div key={edu.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-surface-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.graduationYear && (
                    <span className="text-xs text-surface-600 shrink-0">{edu.graduationYear}</span>
                  )}
                </div>
                {edu.institution && <p className="text-xs font-medium text-teal-700">{edu.institution}</p>}
                {edu.additionalDetails && <p className="text-xs text-surface-600 mt-0.5">{edu.additionalDetails}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Clinical & Professional Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2.5">
            Clinical & Professional Experience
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
                <div className="flex items-center justify-between text-xs font-semibold text-teal-700">
                  <span>{exp.company}</span>
                  {exp.location && <span className="text-surface-500 font-normal">{exp.location}</span>}
                </div>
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
                    <span className="font-semibold">Clinical Outcomes:</span> {exp.achievements}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Training & Specialized Clinical Skills */}
      {hasSkills && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Clinical Training & Specialized Skills
          </h2>
          <div className="space-y-1.5 text-surface-800">
            {skills.technical && skills.technical.length > 0 && (
              <p>
                <span className="font-semibold">Clinical & Technical Procedures:</span>{" "}
                {skills.technical.join(", ")}
              </p>
            )}
            {skills.soft && skills.soft.length > 0 && (
              <p>
                <span className="font-semibold">Patient Care & Team Skills:</span>{" "}
                {skills.soft.join(", ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Research, Quality Initiatives & Projects */}
      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Clinical Audits & Quality Initiatives
          </h2>
          <div className="space-y-2">
            {projects.map((proj) => (
              <div key={proj.id}>
                <span className="font-bold text-surface-900">{proj.title}</span>
                {proj.technologies && (
                  <span className="text-xs text-surface-600"> ({proj.technologies})</span>
                )}
                {proj.description && <p className="text-surface-800 mt-0.5">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Languages */}
      {languages && languages.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Languages Spoken
          </h2>
          <p className="text-surface-800">
            {languages
              .map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language))
              .join(" • ")}
          </p>
        </section>
      )}

      {/* Awards & Achievements */}
      {((awards && awards.length > 0) || (achievements && achievements.length > 0)) && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 border-b border-teal-400 pb-1 mb-2">
            Recognitions & Achievements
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
