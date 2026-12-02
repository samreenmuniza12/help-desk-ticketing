import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import LoginPage from "./LoginPage";

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  it("starts on the sign in form", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Sign in to Helpdesk" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
  });

  it("asks for a valid email before calling the API", async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Password"), "whatever1");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid email address.");
  });

  it("switches to the sign up form and enforces the password length", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Full name"), "Aoife Murphy");
    await userEvent.type(screen.getByLabelText("Email"), "aoife@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 8 characters");
  });
});
