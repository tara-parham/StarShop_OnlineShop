import { useEffect, useRef, type ReactNode } from "react";

function StoreInformationPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <div className="store-container max-w-3xl py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold text-primary">Portfolio demo</p>
      <h1 ref={heading} tabIndex={-1} className="page-heading mb-6">
        {title}
      </h1>
      <article className="surface space-y-5 leading-relaxed text-gray-700 dark:text-slate-300">
        {children}
      </article>
    </div>
  );
}

export function ShippingReturnsPage() {
  return (
    <StoreInformationPage title="Shipping & Returns">
      <p>
        StarShop is a portfolio project. Shipping, returns, and refunds are
        shown for demonstration only.
      </p>
      <p>
        Checkout saves a demo order to your account. It does not take payment or
        ship products. The demo does not accept returns or issue refunds.
      </p>
    </StoreInformationPage>
  );
}

export function PrivacyNoticePage() {
  return (
    <StoreInformationPage title="Privacy Notice">
      <p>
        This notice describes what the StarShop demo stores. Use sample
        information when trying the demo. Don’t reuse a password from another
        site or share personal information in comments or replies.
      </p>
      <section>
        <h2 className="section-heading mb-2">Accounts and demo orders</h2>
        <p>
          The app stores your name, email, and a hash of your password, plus any
          address, city, and ZIP code you save. It also saves your account
          favorites. Demo orders store the contact and shipping details you
          enter, the items, and the order total. Checkout does not collect
          payment details.
        </p>
      </section>
      <section>
        <h2 className="section-heading mb-2">Ratings and comments</h2>
        <p>
          The app saves ratings, comments, replies, and reactions. Comments and
          replies are public, with the text, name, and date and time. Guests who
          leave the name field blank appear as Anonymous. Signed-in comments and
          replies are linked to the account that posted them.
        </p>
      </section>
      <section>
        <h2 className="section-heading mb-2">Cookies and browser storage</h2>
        <p>
          A session cookie keeps you signed in. A guest cookie identifies your
          browser for ratings and reactions. Your browser’s local storage saves
          your cart, guest favorites, and theme choice. Guest favorites are
          added to your account when you sign in.
        </p>
      </section>
      <section>
        <h2 className="section-heading mb-2">Request limits and hosting</h2>
        <p>
          The app uses IP addresses to limit repeated sign-in and feedback
          requests. The code includes no analytics service. StarShop does not
          include analytics. The hosting provider may keep its own logs or
          backups. If a product image is hosted elsewhere, your browser connects
          directly to that image host to load it.
        </p>
      </section>
    </StoreInformationPage>
  );
}
