import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import App from "../App.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { createStore } from "../store.js";

const renderApp = (preloadedGameState) => {
  const store = createStore(preloadedGameState);
  const user = userEvent.setup();

  render(
    <Provider store={store}>
      <AppProvider>
        <App />
      </AppProvider>
    </Provider>,
  );

  return { store, user };
};

const findTaskButton = (title) => {
  return screen.getByRole("button", { name: new RegExp(title, "i") });
};

describe("Task Pet app", () => {
  it("shows three unfinished to-dos, zero coins and food, and names the cat", async () => {
    const { user } = renderApp();

    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(
      screen.getAllByRole("button", { name: /mark complete/i }),
    ).toHaveLength(3);

    const nameInput = screen.getByRole("textbox", { name: "Name your cat" });
    await user.type(nameInput, "Mochi");
    await user.click(screen.getByRole("button", { name: /name my cat/i }));

    expect(screen.getByRole("heading", { name: "Mochi" })).toHaveFocus();
    expect(
      screen.getByAltText("Mochi the cat sitting beside a food bowl"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Name your cat" }),
    ).not.toBeInTheDocument();
  });

  it("awards one coin the first time a to-do is completed and keeps it visible", async () => {
    const { user } = renderApp();
    const bedButton = findTaskButton("Make the bed");

    await user.click(bedButton);

    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
    expect(bedButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/make the bed/i)).toBeInTheDocument();

    await user.click(bedButton);

    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("pays only once when an unfinished to-do is tapped rapidly", () => {
    const { store } = renderApp();
    const bedButton = findTaskButton("Make the bed");

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(bedButton);
    }

    expect(store.getState().game.coins).toBe(1);
    expect(
      store.getState().game.todos.find((todo) => todo.id === "make-the-bed")
        .done,
    ).toBe(true);
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
  });

  it("shows a warning modal and changes nothing when food is unaffordable", async () => {
    const { user } = renderApp();

    await user.click(screen.getByRole("button", { name: /buy food/i }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Not enough coins" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/this tap did not change anything/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);

    await user.click(
      within(dialog).getByRole("button", { name: /back to chores/i }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("traps focus in a modal and restores it to the trigger", async () => {
    const { user } = renderApp();
    const buyButton = screen.getByRole("button", { name: /buy food/i });

    await user.click(buyButton);

    const dialog = screen.getByRole("dialog");
    const closeButton = within(dialog).getByRole("button", {
      name: /close notification/i,
    });
    const actionButton = within(dialog).getByRole("button", {
      name: /back to chores/i,
    });

    expect(actionButton).toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(actionButton).toHaveFocus();

    await user.click(actionButton);
    expect(buyButton).toHaveFocus();
  });

  it("exposes an accessible modal, closes on Escape, and restores focus", async () => {
    const { user } = renderApp();
    const supplies = screen.getByLabelText("Your supplies");
    const buyButton = screen.getByRole("button", { name: /buy food/i });

    expect(supplies).toHaveAttribute("aria-live", "polite");

    await user.click(buyButton);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName("Not enough coins");
    expect(dialog).toHaveAccessibleDescription(/food costs 2 coins/i);

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(buyButton).toHaveFocus();
  });

  it("buys food for 2 coins and feeds the cat without touching coins", async () => {
    const { user, store } = renderApp();

    await user.click(findTaskButton("Make the bed"));
    await user.click(findTaskButton("Wash the dishes"));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^2$/);

    await user.click(screen.getByRole("button", { name: /buy food/i }));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^1$/);

    await user.click(screen.getByRole("button", { name: /feed cat/i }));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", {
        name: "Your pet ate the food!",
      }),
    ).toBeInTheDocument();
    expect(store.getState().game).toMatchObject({ coins: 0, food: 0 });
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    await user.click(
      within(dialog).getByRole("button", { name: /happy purr/i }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lets the user keep spending coins after all to-dos are finished", async () => {
    const { user } = renderApp();

    await user.click(findTaskButton("Make the bed"));
    await user.click(findTaskButton("Wash the dishes"));
    await user.click(findTaskButton("Water the plants"));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^3$/);

    await user.click(screen.getByRole("button", { name: /buy food/i }));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^1$/);

    await user.click(screen.getByRole("button", { name: /buy food/i }));
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^1$/);
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Not enough coins" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/all to-dos are already complete/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/this tap did not change anything/i),
    ).toBeInTheDocument();
  });

  it("keeps rapid Buy food clicks from overspending with many coins", () => {
    const { store } = renderApp({ coins: 5 });
    const buyButton = screen.getByRole("button", { name: /buy food/i });

    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(buyButton);
    }

    expect(store.getState().game).toMatchObject({ coins: 1, food: 2 });
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^1$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^2$/);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(/this tap did not change anything/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/you have 1/i)).toBeInTheDocument();
  });

  it("buys exactly one food when rapid clicks only afford one purchase", () => {
    const { store } = renderApp({ coins: 2 });
    const buyButton = screen.getByRole("button", { name: /buy food/i });

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(buyButton);
    }

    expect(store.getState().game).toMatchObject({ coins: 0, food: 1 });
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^1$/);
  });

  it("warns and changes nothing when trying to feed with no food", async () => {
    const { user } = renderApp();

    await user.click(screen.getByRole("button", { name: /feed cat/i }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "You have no food" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/food costs 2 coins/i)).toBeInTheDocument();
    expect(
      within(dialog).getByText(/this tap did not change anything/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);
  });

  it("still allows valid actions after dismissing an unavailable one", async () => {
    const { user } = renderApp();

    await user.click(screen.getByRole("button", { name: /feed cat/i }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Okay" }),
    );

    await user.click(findTaskButton("Make the bed"));
    await user.click(findTaskButton("Wash the dishes"));
    await user.click(screen.getByRole("button", { name: /buy food/i }));

    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^1$/);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("feeds exactly once when one food is tapped rapidly", () => {
    const { store } = renderApp({ coins: 3, food: 1 });
    const feedButton = screen.getByRole("button", { name: /feed cat/i });

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(feedButton);
    }

    expect(store.getState().game).toMatchObject({ coins: 3, food: 0 });
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^3$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(/this tap did not change anything/i),
    ).toBeInTheDocument();
  });

  it("never feeds the same unit of food twice during rapid taps", () => {
    const { store } = renderApp({ coins: 4, food: 2 });
    const feedButton = screen.getByRole("button", { name: /feed cat/i });

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(feedButton);
    }

    expect(store.getState().game).toMatchObject({ coins: 4, food: 0 });
    expect(screen.getByTestId("coin-balance")).toHaveTextContent(/^4$/);
    expect(screen.getByTestId("food-count")).toHaveTextContent(/^0$/);
  });
});
