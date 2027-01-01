"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";

export interface TemplateProps {
  data: ResumeData;
}

export const PremiumExecutiveTemplate: React.FC<TemplateProps> = ({ data }) => {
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

  const contactParts: { label: string; url?: string }[] = [];
  if (personalInfo.phone) contactParts.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}` });
  if (personalInfo.email) contactParts.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}` });
  if (personalInfo.location) contactParts.push({ label: personalInfo.location });
  if (personalInfo.linkedIn) contactParts.push({ label: "LinkedIn", url: personalInfo.linkedIn });
  if (personalInfo.portfolio) contactParts.push({ label: "Executive Bio", url: personalInfo.portfolio });

  const allCompetencies = [...(skills?.technical || []), ...(skills?.soft || [])];

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-10 sm:p-12 text-[13px] leading-relaxed select-text">
      {/* Restrained, Print-Friendly Executive Header */}
      <header className="border-t-4 border-b border-slate-900 py-4 mb-6 flex items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-slate-950">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm font-semibold uppercase tracking-widest text-slate-700 mt-1">
              {personalInfo.jobTitle}
            </p>
          )}
          {contactParts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-3">
              {contactParts.map((item, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-400">|</span>}
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline">
                      {item.label}
                    </a>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        <TemplatePhoto personalInfo={personalInfo} />
      </header>

      {/* Executive Summary */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2.5">
            Executive Summary
          </h2>
          <p className="text-surface-800 leading-relaxed text-justify">{summary}</p>
        </section>
      )}

      {/* Core Leadership Competencies */}
      {allCompetencies.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2.5">
            Core Competencies
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-xs text-surface-800">
            {allCompetencies.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="text-slate-500">▪</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Leadership & Management Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-3">
            Leadership & Management Experience
          </h2>
          <div className="space-y-4">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-sm text-slate-950">{exp.jobTitle}</span>
                  <span className="text-xs font-semibold text-slate-600 shrink-0">
                    {exp.startDate}
                    {(exp.startDate || exp.endDate || exp.current) && " – "}
                    {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-700 mt-0.5">
                  {exp.company}
                  {exp.location ? ` — ${exp.location}` : ""}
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
                  <p className="text-xs text-slate-800 mt-1.5 pl-3 border-l-2 border-slate-800">
                    <span className="font-bold">Key Accomplishment:</span> {exp.achievements}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Key Accomplishments & Awards */}
      {((achievements && achievements.length > 0) || (awards && awards.length > 0)) && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
            Executive Accomplishments & Honors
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
                {a.issuer ? ` — ${a.issuer}` : ""}
                {a.date ? ` (${a.date})` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Board & Strategic Initiatives */}
      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
            Strategic Initiatives
          </h2>
          <div className="space-y-2">
            {projects.map((proj) => (
              <div key={proj.id}>
                <span className="font-bold text-slate-900">{proj.title}</span>
                {proj.description && <p className="text-surface-800 mt-0.5">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
            Education & Executive Credentials
          </h2>
          <div className="space-y-2">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <span className="font-bold text-slate-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? `, ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.institution && <span className="text-slate-700"> — {edu.institution}</span>}
                </div>
                {edu.graduationYear && (
                  <span className="text-xs text-slate-600 shrink-0">{edu.graduationYear}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certifications & Languages */}
      {((certifications && certifications.length > 0) || (languages && languages.length > 0)) && (
        <section className="space-y-3">
          {certifications && certifications.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
                Board & Professional Certifications
              </h2>
              <div className="space-y-1">
                {certifications.map((cert) => (
                  <div key={cert.id} className="flex items-baseline justify-between gap-2">
                    <span>
                      <span className="font-semibold">{cert.name}</span>
                      {cert.issuer ? ` — ${cert.issuer}` : ""}
                    </span>
                    {cert.date && <span className="text-xs text-slate-600 shrink-0">{cert.date}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {languages && languages.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
                Languages
              </h2>
              <p className="text-surface-800">
                {languages
                  .map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language))
                  .join(" • ")}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
