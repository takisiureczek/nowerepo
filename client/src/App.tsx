import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import HomePage from "@/pages/HomePage";
import PersonalDetailsPage from "@/pages/PersonalDetailsPage";
import PaymentPage from "@/pages/PaymentPage";
import AdminDashboardPage from "@/pages/AdminDashboardPage";
import AdminGeneratorPage from "@/pages/AdminGeneratorPage";
import NotFound from "@/pages/not-found";

function Router() {
  // Check if we have a booking code parameter
  const urlParams = new URLSearchParams(window.location.search);
  const bookingCode = urlParams.get("b");
  
  return (
    <Switch>
      <Route path="/">
        {bookingCode ? <PersonalDetailsPage /> : <HomePage />}
      </Route>
      <Route path="/payment" component={PaymentPage} />
      <Route path="/admin" component={AdminDashboardPage} />
      <Route path="/admin/generator" component={AdminGeneratorPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
