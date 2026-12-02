import React from "react";
import { Composition, Folder } from "remotion";
import { LakeShort, LakeFrames } from "./videos/lake/Bridge";
import { LakePainted } from "./videos/lakep/Main";
import { TOTAL } from "./videos/lakep/plan";

// Proyek ini menimpa src/Root.tsx dari framework (workflow: rsync proj/ -> fw/).
// LakePainted = versi latar lukisan berlapis (gaya Cerita Bang Andy). LakeShort = versi 3D lama (cadangan).
export const Root: React.FC = () => {
  return (
    <>
      <Folder name="Lake">
        <Composition id="LakePainted" component={LakePainted} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
        <Composition id="LakeShort" component={LakeShort} durationInFrames={LakeFrames} fps={30} width={1080} height={1920} />
      </Folder>
    </>
  );
};
