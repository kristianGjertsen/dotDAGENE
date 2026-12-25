import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '../../components/Elements/Button';
import { contactLimits } from '../../lib/contactLimits';

const emptyForm = {
  bedriftsnavn: '',
  kontaktperson: '',
  stilling: '',
  epost: '',
  melding: '',
  ekstra_info: '',
};

const GENERIC_ERROR = 'Klarte ikke å sende';

export const ContactForm = () => {
  const [formData, setFormData] = useState(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [errorMessage, setErrorMessage] = useState(GENERIC_ERROR);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        // 400 og 429 har en forklaring som er skrevet for brukeren.
        const isExplained = res.status === 400 || res.status === 429;
        const data = isExplained ? await res.json().catch(() => null) : null;
        setErrorMessage(data?.error ?? GENERIC_ERROR);
        setSubmitStatus('error');
        return;
      }

      setFormData(emptyForm);
      setSubmitStatus('success');
    } catch (err) {
      console.error(err);
      setErrorMessage(GENERIC_ERROR);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <>
      <div id="contact" className="mx-auto max-w-4xl scroll-mt-20">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Felle for roboter. Skjult for mennesker og skjermlesere. */}
          <div className="absolute -left-[9999px]" aria-hidden="true">
            <label htmlFor="ekstra_info">La dette feltet stå tomt</label>
            <input
              type="text"
              id="ekstra_info"
              name="ekstra_info"
              value={formData.ekstra_info}
              onChange={handleInputChange}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          {/* Bedriftsnavn: full line */}
          <div className="space-y-3">
            <label
              htmlFor="bedriftsnavn"
              className="text-xl text-white"
            >
              Bedriftsnavn <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="bedriftsnavn"
              name="bedriftsnavn"
              maxLength={contactLimits.bedriftsnavn}
              value={formData.bedriftsnavn}
              onChange={handleInputChange}
              required
              placeholder="Navn på bedriften"
              className="w-full border-3 border-black bg-white px-3 py-3 text-lg text-black placeholder:text-gray-500"
            />
          </div>

          {/* Kontaktperson + Stilling: split line */}
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-3">
              <label
                htmlFor="kontaktperson"
                className="text-xl text-white"
              >
                Kontaktperson <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="kontaktperson"
                name="kontaktperson"
                maxLength={contactLimits.kontaktperson}
                value={formData.kontaktperson}
                onChange={handleInputChange}
                required
                placeholder="Ditt navn"
                className="w-full border-3 border-black bg-white px-3 py-3 text-lg text-black placeholder:text-gray-500"
              />
            </div>
            <div className="space-y-3">
              <label
                htmlFor="stilling"
                className="text-xl text-white"
              >
                Stilling <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="stilling"
                name="stilling"
                maxLength={contactLimits.stilling}
                value={formData.stilling}
                onChange={handleInputChange}
                required
                placeholder="Din stilling"
                className="w-full border-3 border-black bg-white px-3 py-3 text-lg text-black placeholder:text-gray-500"
              />
            </div>
          </div>

          {/* E-post: full line */}
          <div className="space-y-3">
            <label htmlFor="epost" className="text-xl text-white">
              E-post <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="epost"
              name="epost"
              maxLength={contactLimits.epost}
              value={formData.epost}
              onChange={handleInputChange}
              required
              placeholder="din@bedrift.no"
              className="w-full border-3 border-black bg-white px-3 py-3 text-lg text-black placeholder:text-gray-500"
            />
          </div>

          {/* Melding: textarea, about 6 lines */}
          <div className="space-y-3">
            <label
              htmlFor="melding"
              className="text-xl text-white"
            >
              Melding (valgfritt)
            </label>
            <textarea
              id="melding"
              name="melding"
              maxLength={contactLimits.melding}
              value={formData.melding}
              onChange={handleInputChange}
              rows={2}
              placeholder="Fortell oss om deres interesse for dotDAGENE, hvilke studenter dere ønsker å møte, eller andre spørsmål..."
              className="min-h-40 resize-y w-full border-3 border-black bg-white px-3 py-3 text-lg text-black placeholder:text-gray-500"
            />
          </div>

          <div className="flex flex-col items-stretch justify-center">
            <Button color="secondary" type="submit" disabled={isSubmitting}>
              Send melding
            </Button>
          </div>

          {submitStatus === 'success' && (
            <div className="bg-secondary border-3 border-black p-6 text-white">
              <p className="text-center text-lg font-medium">
                Takk! Henvendelsen er sendt.
              </p>
            </div>
          )}
          {submitStatus === 'error' && (
            <div className="bg-red-600 border-3 border-black p-6 text-white">
              <p className="text-center text-lg font-medium">
                Oisann! {errorMessage}. Kontakt oss direkte på kontakt@dotdagene.no
              </p>
            </div>
          )}
        </form>
      </div>
    </>
  );
};
