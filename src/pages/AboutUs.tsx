const AboutUs = () => {
  return (
    <div className="min-h-screen py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        <h1 className="text-4xl md:text-5xl font-bold mb-12 text-center">About Us</h1>

        {/* Our Story */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Our Story</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Born between eras — Old Soul New World (OSNW) was created from the realization that timeless style and modern culture can coexist.
            What started as a quiet idea in a small creative space became a movement that blends vintage soul with futuristic vision.
            Every thread, line, and design in OSNW carries a message: to remember where you come from while evolving into who you're meant to be.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            OSNW was founded to represent people who feel deeply, think differently, and chase meaning in a fast-moving world.
            It's more than fashion — it's identity. A space where nostalgia meets innovation, and art meets emotion.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed">
            From the first sketches to the final stitch, each design tells a story — your story — made for dreamers, thinkers, and those who believe that being different is their greatest strength.
          </p>
        </section>

        {/* Our Vision */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Our Vision</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            To become a global symbol of timeless authenticity, inspiring a generation to embrace both their roots and their evolution.
            We envision OSNW as more than a clothing brand — it's a lifestyle, a mindset, and a voice for the youth redefining what it means to belong in a modern world without losing their soul.
          </p>
        </section>

        {/* Our Mission */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Our mission is simple yet powerful:
            To create minimal yet meaningful fashion that reflects the duality of life — the old and the new, the calm and the bold.
            Through every shirt, bottle, and drop, we aim to spark conversations about identity, purpose, and emotional resilience.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Beyond clothing, OSNW supports mental health awareness and creative expression.
            With projects like Call Noir — our AI therapist initiative — we're building bridges between fashion, technology, and emotional support, reminding our community that they're never alone.
          </p>
        </section>

        {/* About the Shirt */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">About the Shirt</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Each OSNW shirt is crafted as a symbol of balance — merging the nostalgia of old-school design with modern simplicity.
            The white and black color palette reflects the brand's philosophy: light and darkness coexisting in harmony.
            Made from high-quality cotton, these shirts offer a soft, premium feel that lasts — representing durability, authenticity, and emotional depth.
          </p>
          <ul className="space-y-2 text-lg text-muted-foreground">
            <li><strong>Material:</strong> 100% premium cotton</li>
            <li><strong>Fit:</strong> Relaxed / street-inspired</li>
            <li><strong>Colors:</strong> White & Black</li>
            <li><strong>Print:</strong> Minimalist front design with "Old Soul New World" and symbolic detailing</li>
            <li><strong>Meaning:</strong> Represents timeless identity in a fast-changing world</li>
          </ul>
          <p className="text-lg text-muted-foreground leading-relaxed mt-4">
            Each shirt isn't just clothing — it's a reminder that you carry both your history and your future with you.
          </p>
        </section>

        {/* AI Therapist */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Call Noir - AI Therapist</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            At OSNW, we believe in supporting not just your style, but your wellbeing. Our AI Therapist is 
            an innovative tool designed to provide emotional support and guidance whenever you need it.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            <strong>The Goal:</strong> To create a safe, accessible space where you can express your thoughts 
            and feelings without judgment. Whether you're dealing with stress, seeking motivation, or simply 
            need someone to talk to, our AI Therapist is here 24/7 to listen and provide thoughtful, 
            compassionate responses.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed">
            This service is part of our commitment to holistic wellness—because looking good should go hand 
            in hand with feeling good. We're here to support your journey, inside and out.
          </p>
        </section>
      </div>
    </div>
  );
};

export default AboutUs;
