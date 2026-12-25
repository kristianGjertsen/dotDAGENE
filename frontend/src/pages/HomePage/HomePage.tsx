import { useEffect } from 'react';
import {
  BuildingOffice2Icon,
  ClockIcon,
  UserGroupIcon,
} from '@heroicons/react/20/solid';

import { Footer } from '../../components/PageSections/Footer/Footer';
import { Header } from '../../components/PageSections/Header/Header';
import { InfoWithButton } from '../../components/Elements/InfoWithButton';
import { Button } from '../../components/Elements/Button';
import { BannerBig, BannerSmall, CalendarButton, Countdown } from '.';
import { AppLayout } from '../../components/Layout/AppLayout';
import { StandMap } from '../../components/Elements/StandMap';
import { event } from '../../lib/event';
import { stands } from './StandMap/StandData';
import standMapUrl from './StandMap/standkart_interactive.svg';

export const HomePage = () => {
  useEffect(() => {
    const previousOverflowX = document.body.style.overflowX;
    document.body.style.overflowX = 'hidden';

    return () => {
      document.body.style.overflowX = previousOverflowX;
    };
  }, []);

  return (
    <>
      <Header />
      <AppLayout>
        <h1 className="sr-only">dotDAGENE – karrieredager på NTNU</h1>
        <div className="relative left-1/2 mt-20 block w-screen -translate-x-1/2 md:hidden">
          <BannerSmall />
        </div>
        <div className="relative left-1/2 mt-20 hidden w-screen -translate-x-1/2 md:block">
          <BannerBig />
        </div>

        <Countdown />
        <section className="px-6 py-20 sm:px-12 lg:px-20">
          <InfoWithButton
            title="Vi gjentar suksessen fra i fjor"
            color="white"
            backImg="white"
            button={
              <Button href="/kontakt" color="primary" size="md">
                Meld interesse
              </Button>
            }
          >
            dotDAGENE er karrieredagene innen digitalisering og teknologi, og
            etter suksessen fra i fjor gjennomføres arrangementet nå for andre
            gang av informatikkstudenter ved NTNU. Vi bygger videre på
            erfaringene fra det første arrangementet og samler fremtidens
            IT-talenter med bransjeledende bedrifter.
          </InfoWithButton>
        </section>
        <section className="px-6 py-20 sm:px-12 lg:px-20">
          <section className="flex w-full flex-col items-stretch justify-center gap-x-4 gap-y-10 sm:flex-row">
            <div className="flex w-full sm:w-1/2">
              <InfoWithButton
                title="Flere hundre studenter"
                color="white"
                backImg="white"
                button={null}
                icon={UserGroupIcon}
              >
                Velkommen til neste års møteplass for morgendagens teknologer!
                Karrieredagene samler flere hundre IT studenter fra informatikk og
                relaterte studieretninger.
              </InfoWithButton>
            </div>

            <div className="flex w-full sm:w-1/2">
              <InfoWithButton
                title="Forrige dotDAGENE"
                color="primary"
                backImg="green"
                icon={ClockIcon}
                button={
                  <Button href="/forrige-dotdagene" color="white" size="md">
                    Se dotDAGENE 2026
                  </Button>
                }
              >
                Se tilbake på dotDAGENE 2026 med deltakende bedrifter og
                standkart.
              </InfoWithButton>
            </div>
          </section>
        </section>

        <section className="px-6 pt-10 pb-30 sm:px-12 lg:px-20">
          <div className="flex flex-col flex-wrap items-center gap-20">
            <div className="mx-auto max-w-5xl">
              <h2 className="text-center text-4xl font-medium">
                Oppdag mulighetene
              </h2>
              <p className="mt-5 text-center">
                dotDAGENE {event.year} samler studenter og bedrifter innen teknologi og
                digitalisering. Her kan du bygge nettverk, utforske
                karrieremuligheter og møte aktører fra bransjen. Arrangementet
                er en arena for nye kontakter, faglig inspirasjon og samarbeid
                mellom studenter og næringsliv.
              </p>
            </div>

            <section className="flex w-full flex-col items-stretch justify-center gap-x-4 gap-y-10">
              <div className="flex w-full">
                <InfoWithButton
                  title="Stands"
                  color="primary"
                  backImg="green"
                  button={<CalendarButton color="white" />}
                  icon={BuildingOffice2Icon}
                >
                  <div className="flex w-full items-center justify-center">
                    <p className="w-[80%]">
                      Få egen stand på dotDAGENE og møt direkte med
                      informatikkstudenter. Perfekt mulighet til å rekruttere de
                      beste talentene innen digitalisering og teknologi.
                    </p>
                  </div>
                </InfoWithButton>
              </div>

              <StandMap
                title={`Standkart for dotDAGENE ${event.year}`}
                description="Hover eller trykk på standene for å se hvem som står hvor."
                svgUrl={standMapUrl}
                stands={stands}
                className="mt-20"
              />
            </section>
          </div>
        </section>
      </AppLayout>
      <Footer />
    </>
  );
};
