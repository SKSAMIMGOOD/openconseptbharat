"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";
import { Mail, Phone, MapPin, Github, Linkedin, Globe } from "lucide-react";

export interface TemplateProps {
  data: ResumeData;
}

export const TechnicalProTemplate: React.FC<TemplateProps> = ({ data }) => {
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
  if (personalInfo.github) contactItems.push({ label: personalInfo.github.replace(/^https?:\/\/(www\.)?/, ""), url: personalInfo.github, icon: <Github className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.linkedIn) contactItems.push({ label: personalInfo.linkedIn.replace(/^https?:\/\/(www\.)?/, ""), url: personalInfo.linkedIn, icon: <Linkedin className="w-3.5 h-3.5 text-brand-600" /> });
  if (personalInfo.portfolio) contactItems.push({ label: personalInfo.portfolio.replace(/^https?:\/\/(www\.)?/, ""), url: personalInfo.portfolio, icon: <Globe className="w-3.5 h-3.5 text-brand-600" /> });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-8 sm:p-10 text-[12.5px] leading-snug select-text">
      {/* Compact Engineering Header */}
      <header className="border-b-2 border-brand-600 pb-3.5 mb-4 flex items-start justify-between gap-5">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-surface-900">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm font-semibold text-brand-600 mt-0.5">
              {personalInfo.jobTitle}
            </p>
          )}
          {contactItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-surface-600 mt-2">
              {contactItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1">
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

      {/* Technical Summary */}
      {summary && summary.trim() && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-1.5">
            Technical Summary
          </h2>
          <p className="text-surface-800 leading-relaxed">{summary}</p>
        </section>
      )}

      {/* Prominent Technical Skills Matrix (Plain Text, ATS-Extractable) */}
      {hasSkills && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Technical Skills & Stack
          </h2>
          <div className="space-y-1.5 bg-brand-50/40 border border-brand-100/60 rounded-md p-2.5">
            {skills.technical && skills.technical.length > 0 && (
              <p>
                <span className="font-bold text-surface-900">Technologies & Tools: </span>
                <span className="text-surface-800">{skills.technical.join(" • ")}</span>
              </p>
            )}
            {skills.soft && skills.soft.length > 0 && (
              <p>
                <span className="font-bold text-surface-900">Engineering Practices: </span>
                <span className="text-surface-800">{skills.soft.join(" • ")}</span>
              </p>
            )}
          </div>
        </section>
      )}

      {/* Professional Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Work Experience
          </h2>
          <div className="space-y-3">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div>
                    <span className="font-bold text-surface-900">{exp.jobTitle}</span>
                    {exp.company && (
                      <span className="text-brand-700 font-semibold"> | {exp.company}</span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-surface-600 shrink-0">
                    {exp.startDate}
                    {(exp.startDate || exp.endDate || exp.current) && " – "}
                    {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                {exp.location && (
                  <p className="text-[11px] text-surface-500">{exp.location}</p>
                )}
                {exp.responsibilities && (
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-surface-800">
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
                  <p className="text-xs text-surface-800 mt-1">
                    <span className="font-semibold text-brand-700">Impact:</span> {exp.achievements}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Technical Projects */}
      {projects && projects.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-2">
            Technical Projects
          </h2>
          <div className="space-y-2.5">
            {projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-surface-900">{proj.title}</span>
                  {proj.projectUrl && (
                    <a
                      href={proj.projectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-mono text-brand-600 hover:underline shrink-0"
                    >
                      {proj.projectUrl.replace(/^https?:\/\/(www\.)?/, "")}
                    </a>
                  )}
                </div>
                {proj.technologies && (
                  <p className="text-xs font-mono text-surface-600">Stack: {proj.technologies}</p>
                )}
                {proj.description && <p className="text-surface-800 mt-0.5">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certifications */}
      {certifications && certifications.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-1.5">
            Certifications & Technical Credentials
          </h2>
          <div className="space-y-1">
            {certifications.map((cert) => (
              <div key={cert.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <span className="font-semibold text-surface-900">{cert.name}</span>
                  {cert.issuer ? ` — ${cert.issuer}` : ""}
                </span>
                {cert.date && <span className="text-xs font-mono text-surface-600 shrink-0">{cert.date}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education && education.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-1.5">
            Education
          </h2>
          <div className="space-y-2">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <span className="font-bold text-surface-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.institution && <span className="text-surface-600"> — {edu.institution}</span>}
                  {edu.additionalDetails && (
                    <p className="text-xs text-surface-600">{edu.additionalDetails}</p>
                  )}
                </div>
                {edu.graduationYear && (
                  <span className="text-xs font-mono text-surface-600 shrink-0">{edu.graduationYear}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Awards & Achievements */}
      {((awards && awards.length > 0) || (achievements && achievements.length > 0)) && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-1.5">
            Honors & Achievements
          </h2>
          <ul className="list-disc pl-4 space-y-1">
            {awards.map((a) => (
              <li key={a.id}>
                <span className="font-semibold">{a.title}</span>
                {a.issuer ? ` (${a.issuer})` : ""}
                {a.date ? ` — ${a.date}` : ""}
                {a.summary ? `: ${a.summary}` : ""}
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

      {/* Languages */}
      {languages && languages.length > 0 && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-700 border-b border-brand-200 pb-1 mb-1.5">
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
