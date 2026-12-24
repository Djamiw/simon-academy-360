import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Simon Academy 360° — De l'inspiration à l'action" },
      {
        name: "description",
        content:
          "L'académie de transformation du Coach Simon : formations, conférences, bibliothèque et mentor IA pour passer de l'inspiration à l'action.",
      },
      { name: "theme-color", content: "#091612" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..800;1,400..800&family=Manrope:wght@300..800&family=Inter:wght@300..700&family=Cormorant+Garamond:ital,wght@0,400..700;1,400..700&family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300..700&family=Plus+Jakarta+Sans:wght@300..800&display=swap",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <Outlet />
      <Toaster />
    </AuthProvider>
  );
}

function RootDocument({ children }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body data-react-root="true" className="bg-forest-900 text-ivory">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}