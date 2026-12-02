import React from "react";
import { Composition, Folder } from "remotion";
import { LakeShort, LakeFrames } from "./videos/lake/Bridge";

// Proyek ini menimpa src/Root.tsx dari framework (workflow: rsync proj/ -> fw/).
// Komposisi Demo bawaan framework sengaja tidak didaftarkan; hanya Lake.
export const Root: React.FC = () => {
  return (
    <>
      <Folder name="Lake">
        <Composition
          id="LakeShort"
          component={LakeShort}
          durationInFrames={LakeFrames}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
    </>
  );
};
