import React from "react";
import { Composition } from "remotion";
import { PruebaShort, PRUEBA_FRAMES } from "./videos/prueba/Prueba";
import { MusicalShort, MUSICAL_FRAMES } from "./videos/musical/Musical";
import { ArbolShort, ARBOL_FRAMES } from "./videos/arbol/Arbol";
import { ArbolCortoShort, CORTO_FRAMES } from "./videos/arbol/ArbolCorto";
// Registra cada short nuevo aquí, con su propio id.
export const Root: React.FC = () => (
  <>
    <Composition id="Prueba" component={PruebaShort} durationInFrames={PRUEBA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Musical" component={MusicalShort} durationInFrames={MUSICAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Arbol" component={ArbolShort} durationInFrames={ARBOL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ArbolCorto" component={ArbolCortoShort} durationInFrames={CORTO_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
