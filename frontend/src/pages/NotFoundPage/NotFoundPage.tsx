import { Button } from '../../components/Elements/Button';
import { AppLayout } from '../../components/Layout/AppLayout';
import { Footer } from '../../components/PageSections/Footer/Footer';
import { Header } from '../../components/PageSections/Header/Header';

export const NotFoundPage = () => (
  <>
    <Header />
    <AppLayout>
      <section className="mx-auto flex max-w-4xl flex-col items-center gap-8 px-6 py-24 text-center">
        <div>
          <h1 className="text-4xl font-medium md:text-5xl">
            404
          </h1>
          <p className="mt-4 text-lg text-gray-700">
            Siden kan være flyttet eller slettet, eller så er adressen feil.
          </p>
        </div>
        <Button href="/" color="primary">
          Til forsiden
        </Button>
      </section>
    </AppLayout>
    <Footer />
  </>
);
