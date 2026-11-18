import React from 'react';
import {Composition, Series, useCurrentFrame} from 'remotion';
import {SLIDES} from './slides';
import {SlideNo, Step} from './ui';

export const SLIDE_FRAMES = 150; // 5 s per slide at 30 fps
const FRAMES_PER_STEP = 16; // builds play one after another; the last still (frame 149) shows them all

const Video: React.FC<{S: React.FC; i: number}> = ({S, i}) => {
  const frame = useCurrentFrame();
  return (
    <Step.Provider value={{live: false, t: frame / FRAMES_PER_STEP}}>
      <SlideNo.Provider value={i + 1}>
        <S />
      </SlideNo.Provider>
    </Step.Provider>
  );
};

const Deck: React.FC = () => (
  <Series>
    {SLIDES.map((S, i) => (
      <Series.Sequence key={i} durationInFrames={SLIDE_FRAMES}>
        <Video S={S} i={i} />
      </Series.Sequence>
    ))}
  </Series>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Deck" component={Deck} durationInFrames={SLIDES.length * SLIDE_FRAMES} fps={30} width={1920} height={1080} />
    {SLIDES.map((S, i) => (
      <Composition
        key={i}
        id={`Slide-${String(i + 1).padStart(2, '0')}`}
        component={() => <Video S={S} i={i} />}
        durationInFrames={SLIDE_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
    ))}
  </>
);
