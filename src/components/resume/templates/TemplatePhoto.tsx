"use client";

import React from "react";
import { PersonalInfo } from "@/types/resume";
import { getPhotoDimensions } from "@/lib/resume/resume-photo";

export const TemplatePhoto: React.FC<{ personalInfo: PersonalInfo }> = ({
  personalInfo,
}) => {
  if (!personalInfo.showPhoto || !personalInfo.photoUrl) return null;

  const photoDims = getPhotoDimensions(
    personalInfo.photoSize,
    personalInfo.photoShape
  );

  return (
    <div
      className={`shrink-0 overflow-hidden ${
        photoDims.isCircle ? "rounded-full" : "rounded-none"
      }`}
      style={{
        width: `${photoDims.previewWidthPx}px`,
        height: `${photoDims.previewHeightPx}px`,
        minWidth: `${photoDims.previewWidthPx}px`,
        minHeight: `${photoDims.previewHeightPx}px`,
        maxWidth: `${photoDims.previewWidthPx}px`,
        maxHeight: `${photoDims.previewHeightPx}px`,
        flex: `0 0 ${photoDims.previewWidthPx}px`,
        borderRadius: photoDims.isCircle ? "50%" : "0",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={personalInfo.photoUrl}
        alt={personalInfo.fullName || "Profile"}
        className={`w-full h-full object-cover block ${
          photoDims.isCircle ? "rounded-full" : "rounded-none"
        }`}
        style={{
          width: "100%",
          height: "100%",
          maxWidth: "100%",
          maxHeight: "100%",
          objectFit: "cover",
          objectPosition: "center",
          borderRadius: photoDims.isCircle ? "50%" : "0",
          display: "block",
        }}
      />
    </div>
  );
};
