import { Composition } from "remotion";
import { CommunityLoop } from "./CommunityLoop";
import { CoursesLoop } from "./CoursesLoop";
import { LearnLoop } from "./LearnLoop";
import { MarketsMateLoop } from "./MarketsMateLoop";
import { NewsletterLoop } from "./NewsletterLoop";
import { WebinarsLoop } from "./WebinarsLoop";

// One 8-second, 1280 × 800 loop per product, shown in the home page walkthrough.

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="LearnLoop" component={LearnLoop} durationInFrames={240} fps={30} width={1280} height={800} />
      <Composition id="NewsletterLoop" component={NewsletterLoop} durationInFrames={240} fps={30} width={1280} height={800} />
      <Composition id="MarketsMateLoop" component={MarketsMateLoop} durationInFrames={240} fps={30} width={1280} height={800} />
      <Composition id="CommunityLoop" component={CommunityLoop} durationInFrames={240} fps={30} width={1280} height={800} />
      <Composition id="WebinarsLoop" component={WebinarsLoop} durationInFrames={240} fps={30} width={1280} height={800} />
      <Composition id="CoursesLoop" component={CoursesLoop} durationInFrames={240} fps={30} width={1280} height={800} />
    </>
  );
};
