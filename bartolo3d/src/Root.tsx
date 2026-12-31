import React from "react";
import { Composition } from "remotion";
import { PruebaShort, PRUEBA_FRAMES } from "./videos/prueba/Prueba";
import { MusicalShort, MUSICAL_FRAMES } from "./videos/musical/Musical";
import { ArbolShort, ARBOL_FRAMES } from "./videos/arbol/Arbol";
import { ArbolCortoShort, CORTO_FRAMES } from "./videos/arbol/ArbolCorto";
import { Cap01Short, CAP01_FRAMES } from "./videos/cap01/Cap01";
import { Cap02Short, CAP02_FRAMES } from "./videos/cap02/Cap02";
import { Cap03Short, CAP03_FRAMES } from "./videos/cap03/Cap03";
import { Cap04Short, CAP04_FRAMES } from "./videos/cap04/Cap04";
import { Cap05Short, CAP05_FRAMES } from "./videos/cap05/Cap05";
import { Cap06Short, CAP06_FRAMES } from "./videos/cap06/Cap06";
// Registra cada short nuevo aquí, con su propio id.
export const Root: React.FC = () => (
  <>
    <Composition id="Prueba" component={PruebaShort} durationInFrames={PRUEBA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Musical" component={MusicalShort} durationInFrames={MUSICAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Arbol" component={ArbolShort} durationInFrames={ARBOL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ArbolCorto" component={ArbolCortoShort} durationInFrames={CORTO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap01" component={Cap01Short} durationInFrames={CAP01_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap02" component={Cap02Short} durationInFrames={CAP02_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap03" component={Cap03Short} durationInFrames={CAP03_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap04" component={Cap04Short} durationInFrames={CAP04_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap05" component={Cap05Short} durationInFrames={CAP05_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cap06" component={Cap06Short} durationInFrames={CAP06_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
