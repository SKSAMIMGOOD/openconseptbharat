"use client";

import React from "react";
import { ResumeData } from "@/types/resume";
import { TemplatePhoto } from "./TemplatePhoto";
import { Mail, Phone, MapPin, Globe, Linkedin, Github, Twitter, ExternalLink } from "lucide-react";

export interface TemplateProps {
  data: ResumeData;
}

export const ModernPortfolioTemplate: React.FC<TemplateProps> = ({ data }) => {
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
  if (personalInfo.email) contactItems.push({ label: personalInfo.email, url: `mailto:${personalInfo.email}`, icon: <Mail className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.phone) contactItems.push({ label: personalInfo.phone, url: `tel:${personalInfo.phone.replace(/\s+/g, "")}`, icon: <Phone className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.location) contactItems.push({ label: personalInfo.location, icon: <MapPin className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.portfolio) contactItems.push({ label: personalInfo.portfolio.replace(/^https?:\/\/(www\.)?/, ""), url: personalInfo.portfolio, icon: <Globe className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.linkedIn) contactItems.push({ label: "LinkedIn", url: personalInfo.linkedIn, icon: <Linkedin className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.github) contactItems.push({ label: "GitHub", url: personalInfo.github, icon: <Github className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });
  if (personalInfo.twitter) contactItems.push({ label: "Twitter / X", url: personalInfo.twitter, icon: <Twitter className="w-3.5 h-3.5 shrink-0 text-violet-600" /> });

  const hasSidebarContent =
    contactItems.length > 0 ||
    (skills?.technical?.length || 0) > 0 ||
    (skills?.soft?.length || 0) > 0 ||
    (languages?.length || 0) > 0 ||
    (certifications?.length || 0) > 0;

  return (
    <div className="w-full bg-white text-surface-900 font-sans p-6 sm:p-9 text-[12.5px] leading-relaxed select-text">
      {/* Contemporary Portfolio Header */}
      <header className="border-b-2 border-violet-500 pb-4 mb-5 flex items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-surface-900">
            {personalInfo.fullName || "Your Full Name"}
          </h1>
          {personalInfo.jobTitle && (
            <p className="text-sm sm:text-base font-semibold text-violet-700 mt-1">
              {personalInfo.jobTitle}
            </p>
          )}
        </div>
        <TemplatePhoto personalInfo={personalInfo} />
      </header>

      {/* Two-Column Portfolio Layout */}
      <div className={`grid grid-cols-1 ${hasSidebarContent ? "sm:grid-cols-12" : ""} gap-6 items-start`}>
        {/* Left Sidebar (Contact, Skills, Languages, Certifications) */}
        {hasSidebarContent && (
          <aside className="sm:col-span-4 space-y-5 bg-violet-50/40 border border-violet-100 rounded-xl p-4">
            {contactItems.length > 0 && (
              <section>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                  Contact & Links
                </h2>
                <div className="space-y-1.5 text-xs">
                  {contactItems.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 break-all">
                      <span className="mt-0.5">{item.icon}</span>
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline text-surface-700">
                          {item.label}
                        </a>
                      ) : (
                        <span className="text-surface-700">{item.label}</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {((skills?.technical?.length || 0) > 0 || (skills?.soft?.length || 0) > 0) && (
              <section>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                  Skills & Tools
                </h2>
                {skills.technical && skills.technical.length > 0 && (
                  <div className="mb-2">
                    <p className="text-[10px] font-semibold uppercase text-surface-500 mb-1">Core & Creative</p>
                    <div className="flex flex-wrap gap-1">
                      {skills.technical.map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {skills.soft && skills.soft.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-surface-500 mb-1">Collaboration</p>
                    <p className="text-xs text-surface-700">{skills.soft.join(", ")}</p>
                  </div>
                )}
              </section>
            )}

            {languages && languages.length > 0 && (
              <section>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                  Languages
                </h2>
                <div className="space-y-1 text-xs">
                  {languages.map((l) => (
                    <div key={l.id} className="flex justify-between gap-2">
                      <span className="font-medium text-surface-800">{l.language}</span>
                      {l.proficiency && <span className="text-surface-500">{l.proficiency}</span>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {certifications && certifications.length > 0 && (
              <section>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                  Certifications
                </h2>
                <div className="space-y-1.5 text-xs">
                  {certifications.map((c) => (
                    <div key={c.id}>
                      <p className="font-semibold text-surface-800">{c.name}</p>
                      {(c.issuer || c.date) && (
                        <p className="text-[11px] text-surface-500">
                          {c.issuer}
                          {c.date ? ` (${c.date})` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>
        )}

        {/* Right Main Column (Summary, Featured Projects, Experience, Education, Awards) */}
        <div className={`${hasSidebarContent ? "sm:col-span-8" : ""} space-y-5`}>
          {summary && summary.trim() && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                Creative Profile
              </h2>
              <p className="text-surface-800 leading-relaxed">{summary}</p>
            </section>
          )}

          {/* Featured Portfolio Projects First */}
          {projects && projects.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2.5">
                Featured Projects & Portfolio
              </h2>
              <div className="space-y-3">
                {projects.map((proj) => (
                  <div key={proj.id} className="p-2.5 rounded-lg border border-violet-100 bg-violet-50/40">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-surface-900">{proj.title}</span>
                      {proj.projectUrl && (
                        <a
                          href={proj.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:underline shrink-0"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {proj.technologies && (
                      <p className="text-[11px] font-medium text-violet-700 mt-0.5">{proj.technologies}</p>
                    )}
                    {proj.description && <p className="text-surface-800 mt-1">{proj.description}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Professional & Freelance Experience */}
          {experiences && experiences.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2.5">
                Experience
              </h2>
              <div className="space-y-3">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                      <span className="font-bold text-surface-900">{exp.jobTitle}</span>
                      <span className="text-xs text-surface-500 shrink-0">
                        {exp.startDate}
                        {(exp.startDate || exp.endDate || exp.current) && " – "}
                        {exp.current ? "Present" : exp.endDate}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-violet-700">
                      {exp.company}
                      {exp.location ? ` • ${exp.location}` : ""}
                    </p>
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
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {education && education.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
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
                      {edu.institution && <p className="text-xs text-surface-600">{edu.institution}</p>}
                    </div>
                    {edu.graduationYear && (
                      <span className="text-xs text-surface-500 shrink-0">{edu.graduationYear}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Awards & Achievements */}
          {((awards && awards.length > 0) || (achievements && achievements.length > 0)) && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 border-b border-violet-200 pb-1 mb-2">
                Awards & Recognition
              </h2>
              <ul className="list-disc pl-4 space-y-1">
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
      </div>
    </div>
  );
};
