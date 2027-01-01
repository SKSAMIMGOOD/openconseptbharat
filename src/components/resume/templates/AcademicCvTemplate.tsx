"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";

export interface TemplateProps {
  data: ResumeData;
}

export const AcademicCvTemplate: React.FC<TemplateProps> = ({ data }) => {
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

  const hasPhoto = Boolean(personalInfo.showPhoto && personalInfo.photoUrl);

  const contactParts: { label: string; url?: string }[] = [];
  if (personalInfo.email) contactParts.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}` });
  if (personalInfo.phone) contactParts.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}` });
  if (personalInfo.location) contactParts.push({ label: personalInfo.location });
  if (personalInfo.linkedIn) contactParts.push({ label: "LinkedIn", url: personalInfo.linkedIn });
  if (personalInfo.github) contactParts.push({ label: "GitHub", url: personalInfo.github });
  if (personalInfo.portfolio) contactParts.push({ label: "Academic Profile", url: personalInfo.portfolio });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-serif p-10 sm:p-12 text-[13px] leading-relaxed select-text">
      {/* Formal Center-Aligned Scholarly Header */}
      <header
        className={`border-b-2 border-slate-800 pb-4 mb-6 ${
          hasPhoto ? "flex items-start justify-between gap-6 text-left" : "text-center"
        }`}
      >
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm font-medium text-slate-700 mt-1 italic">
              {personalInfo.jobTitle}
            </p>
          )}
          {contactParts.length > 0 && (
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-2.5 ${
                hasPhoto ? "justify-start" : "justify-center"
              }`}
            >
              {contactParts.map((item, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-400">•</span>}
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

      {/* Research Interests / Academic Profile */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
            Research Interests & Academic Profile
          </h2>
          <p className="text-surface-800 leading-relaxed text-justify">{summary}</p>
        </section>
      )}

      {/* Education First */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2.5">
            Education & Academic Credentials
          </h2>
          <div className="space-y-3">
            {education.map((edu) => (
              <div key={edu.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-slate-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}
                  </span>
                  {edu.graduationYear && (
                    <span className="text-xs text-slate-600 font-medium shrink-0">
                      {edu.graduationYear}
                    </span>
                  )}
                </div>
                {edu.institution && (
                  <p className="text-xs italic text-slate-700">{edu.institution}</p>
                )}
                {edu.additionalDetails && (
                  <p className="text-xs text-slate-600 mt-1">{edu.additionalDetails}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Research & Academic Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2.5">
            Academic & Research Experience
          </h2>
          <div className="space-y-3.5">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-slate-900">{exp.jobTitle}</span>
                  <span className="text-xs text-slate-600 shrink-0">
                    {exp.startDate}
                    {(exp.startDate || exp.endDate || exp.current) && " – "}
                    {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs italic text-slate-700">
                  <span>{exp.company}</span>
                  {exp.location && <span>{exp.location}</span>}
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
                  <p className="text-xs text-slate-700 mt-1">
                    <span className="font-semibold">Key Contributions:</span> {exp.achievements}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Publications & Research Projects */}
      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2.5">
            Publications & Research Projects
          </h2>
          <div className="space-y-2.5">
            {projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-slate-900">{proj.title}</span>
                  {proj.projectUrl && (
                    <a
                      href={proj.projectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-slate-600 underline shrink-0"
                    >
                      Reference Link
                    </a>
                  )}
                </div>
                {proj.technologies && (
                  <p className="text-xs italic text-slate-600">{proj.technologies}</p>
                )}
                {proj.description && <p className="text-surface-800 mt-0.5">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certifications & Professional Qualifications */}
      {certifications && certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
            Certifications & Academic Qualifications
          </h2>
          <div className="space-y-1.5">
            {certifications.map((cert) => (
              <div key={cert.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <span className="font-semibold text-slate-900">{cert.name}</span>
                  {cert.issuer ? `, ${cert.issuer}` : ""}
                </span>
                {cert.date && <span className="text-xs text-slate-600 shrink-0">{cert.date}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Awards & Honors */}
      {awards && awards.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
            Honors, Grants & Awards
          </h2>
          <div className="space-y-1.5">
            {awards.map((award) => (
              <div key={award.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {award.title}
                    {award.issuer ? ` — ${award.issuer}` : ""}
                  </span>
                  {award.date && <span className="text-xs text-slate-600 shrink-0">{award.date}</span>}
                </div>
                {award.summary && <p className="text-xs text-slate-700">{award.summary}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Achievements */}
      {achievements && achievements.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
            Selected Achievements
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {achievements.map((ach) => (
              <li key={ach.id}>
                <span className="font-semibold">{ach.title}</span>
                {ach.description ? `: ${ach.description}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Skills & Methodologies */}
      {hasSkills && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
            Research Methodologies & Technical Skills
          </h2>
          <div className="space-y-1 text-surface-800">
            {skills.technical && skills.technical.length > 0 && (
              <p>
                <span className="font-semibold">Technical & Analytical:</span>{" "}
                {skills.technical.join(", ")}
              </p>
            )}
            {skills.soft && skills.soft.length > 0 && (
              <p>
                <span className="font-semibold">Teaching & Academic:</span>{" "}
                {skills.soft.join(", ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Languages */}
      {languages && languages.length > 0 && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-1 mb-2">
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
