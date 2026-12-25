
import { useState } from "react";
import {
  Mail,
  MapPin,
  Phone,
  Send,
  MessageSquare,
  Clock,
} from "lucide-react";

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setStatus("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setIsSubmitting(true);

    // Frontend-only placeholder.
    // Connect this form to a backend API when its route is available.
    setTimeout(() => {
      setStatus(
        "Your message has been prepared. Contact form submission is not connected to the server yet."
      );

      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });

      setIsSubmitting(false);
    }, 500);
  };

  const contactDetails = [
    {
      icon: Mail,
      title: "Email",
      value: "sbnaol@gmail.com",
      description: "Send us your questions and feedback.",
    },
    {
      icon: Phone,
      title: "Phone",
      value: "+251970548916",
    //   description: "Add your official contact number.",
    },
    {
      icon: MapPin,
      title: "Location",
      value: "Adama",
      description: "Adama.",
    },
    {
      icon: Clock,
      title: "Support Hours",
      value: "All day",
      description: "we are available from monday to monday.",
    },
  ];

  return (
    <div className="bg-background text-foreground">
      {/* Hero */}
      <section className=" from-slate-950 via-slate-900 to-emerald-950 px-6 py-20 text-center text-black">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
            <MessageSquare size={30} />
          </div>

          <h1 className="mt-6 text-4xl font-bold sm:text-5xl">
            Get in Touch
          </h1>
        </div>
      </section>

      {/* Contact Content */}
      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-5">
        {/* Contact Information */}
        <div className="lg:col-span-2">
          <p className="font-semibold uppercase tracking-wider text-emerald-600">
            Contact Information
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            you can contact us through this
          </h2>

          <p className="mt-4 leading-7 text-muted-foreground">
            Reach out to the LearnTech team. We're happy to hear your
            feedback and help with your questions.
          </p>

          <div className="mt-8 space-y-6">
            {contactDetails.map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <Icon size={23} />
                  </div>

                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm font-medium">
                      {item.value}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
