"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";

export interface TemplateProps {
  data: ResumeData;
}

export const ProfessionalBiodataTemplate: React.FC<TemplateProps> = ({ data }) => {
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

  const personalParticulars: { label: string; value: string }[] = [];
  if (personalInfo.fullName) personalParticulars.push({ label: "Full Name", value: personalInfo.fullName });
  if (personalInfo.jobTitle) personalParticulars.push({ label: "Designation / Role", value: personalInfo.jobTitle });
  if (personalInfo.email) personalParticulars.push({ label: "Email Address", value: personalInfo.email });
  if (personalInfo.phone) personalParticulars.push({ label: "Contact Number", value: personalInfo.phone });
  if (personalInfo.location) personalParticulars.push({ label: "Address / Location", value: personalInfo.location });
  if (personalInfo.dob) personalParticulars.push({ label: "Date of Birth", value: personalInfo.dob });
  if (personalInfo.nationality) personalParticulars.push({ label: "Nationality", value: personalInfo.nationality });
  if (personalInfo.maritalStatus) personalParticulars.push({ label: "Marital Status", value: personalInfo.maritalStatus });
  if (personalInfo.linkedIn) personalParticulars.push({ label: "LinkedIn", value: personalInfo.linkedIn });
  if (personalInfo.portfolio) personalParticulars.push({ label: "Website / Portfolio", value: personalInfo.portfolio });

  const hasSkills = (skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-serif p-10 sm:p-12 text-[13px] leading-relaxed select-text">
      {/* Traditional Center-Aligned Biodata Heading */}
      <header className="border-b-2 border-stone-800 pb-4 mb-6">
        <div className={hasPhoto ? "flex items-center justify-between gap-6" : "text-center"}>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-stone-600 mb-1">
              Curriculum Vitae / Biodata
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              {personalInfo.fullName || "Your Full Name"}
            </h1>
            {personalInfo.jobTitle && (
              <p className="text-sm font-medium text-stone-700 mt-0.5">
                {personalInfo.jobTitle}
              </p>
            )}
          </div>
          <TemplatePhoto personalInfo={personalInfo} />
        </div>
      </header>

      {/* Career Objective */}
      {summary && summary.trim() && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2">
            Career Objective
          </h2>
          <p className="text-surface-800 leading-relaxed text-justify">{summary}</p>
        </section>
      )}

      {/* Personal Particulars (Only renders provided fields) */}
      {personalParticulars.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2.5">
            Personal Particulars
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
            {personalParticulars.map((item) => (
              <div key={item.label} className="flex items-baseline gap-2 border-b border-stone-100 pb-1">
                <span className="font-semibold text-stone-700 w-32 shrink-0">{item.label}:</span>
                <span className="text-stone-900 break-all">{item.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Educational Qualifications */}
      {education && education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2.5">
            Educational Qualifications
          </h2>
          <div className="space-y-2.5">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <span className="font-bold text-stone-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` (${edu.fieldOfStudy})` : ""}
                  </span>
                  {edu.institution && <p className="text-xs text-stone-700">{edu.institution}</p>}
                  {edu.additionalDetails && <p className="text-xs text-stone-600">{edu.additionalDetails}</p>}
                </div>
                {edu.graduationYear && (
                  <span className="text-xs font-medium text-stone-600 shrink-0">{edu.graduationYear}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Professional Experience */}
      {experiences && experiences.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2.5">
            Professional Experience
          </h2>
          <div className="space-y-3">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <span className="font-bold text-stone-900">
                    {exp.jobTitle}
                    {exp.company ? ` — ${exp.company}` : ""}
                  </span>
                  <span className="text-xs text-stone-600 shrink-0">
                    {exp.startDate}
                    {(exp.startDate || exp.endDate || exp.current) && " – "}
                    {exp.current ? "Present" : exp.endDate}
                  </span>
                </div>
                {exp.location && <p className="text-xs text-stone-600">{exp.location}</p>}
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

      {/* Skills & Languages */}
      {(hasSkills || (languages && languages.length > 0)) && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2">
            Skills & Languages
          </h2>
          <div className="space-y-1.5 text-surface-800">
            {skills.technical && skills.technical.length > 0 && (
              <p>
                <span className="font-semibold">Technical / Core Skills:</span>{" "}
                {skills.technical.join(", ")}
              </p>
            )}
            {skills.soft && skills.soft.length > 0 && (
              <p>
                <span className="font-semibold">Interpersonal Strengths:</span>{" "}
                {skills.soft.join(", ")}
              </p>
            )}
            {languages && languages.length > 0 && (
              <p>
                <span className="font-semibold">Languages Known:</span>{" "}
                {languages
                  .map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language))
                  .join(", ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Certifications, Projects & Awards */}
      {certifications && certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2">
            Certifications & Training
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {certifications.map((c) => (
              <li key={c.id}>
                <span className="font-semibold">{c.name}</span>
                {c.issuer ? ` — ${c.issuer}` : ""}
                {c.date ? ` (${c.date})` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {projects && projects.length > 0 && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2">
            Key Projects
          </h2>
          <div className="space-y-2">
            {projects.map((p) => (
              <div key={p.id}>
                <span className="font-semibold">{p.title}</span>
                {p.description && <p className="text-xs text-surface-800">{p.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {((awards && awards.length > 0) || (achievements && achievements.length > 0)) && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-300 pb-1 mb-2">
            Awards & Achievements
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

      {/* Formal Declaration */}
      <section className="pt-4 border-t border-stone-300 mt-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-1.5">
          Declaration
        </h2>
        <p className="text-xs text-stone-700 italic">
          I hereby declare that the information furnished above is true, complete, and accurate to the best of my knowledge and belief.
        </p>
        <div className="flex items-end justify-between mt-6 text-xs text-stone-700">
          <div>
            <p>Date: ___________________</p>
            {personalInfo.location && <p className="mt-1">Place: {personalInfo.location}</p>}
          </div>
          <div className="text-right">
            <p className="font-semibold text-stone-900">
              ({personalInfo.fullName || "Signature"})
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
