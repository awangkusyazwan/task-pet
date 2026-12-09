import { describe, expect, it } from "vitest";
import {
  buyFood,
  completeTodo,
  createInitialGameState,
  createStore,
  feedPet,
} from "../store.js";

describe("game store", () => {
  it("starts with three unfinished to-dos, zero coins, and zero food", () => {
    const state = createInitialGameState();

    expect(state.coins).toBe(0);
    expect(state.food).toBe(0);
    expect(state.todos).toHaveLength(3);
    expect(state.todos.every((todo) => todo.done === false)).toBe(true);
  });

  it("awards exactly one coin the first time a to-do is completed", () => {
    const store = createStore();

    store.dispatch(completeTodo("make-the-bed"));
    let state = store.getState().game;
    expect(state.coins).toBe(1);
    expect(state.todos.filter((todo) => todo.done)).toHaveLength(1);
    expect(state.todos.find((todo) => todo.id === "make-the-bed").done).toBe(
      true,
    );

    store.dispatch(completeTodo("make-the-bed"));
    store.dispatch(completeTodo("make-the-bed"));

    state = store.getState().game;
    expect(state.coins).toBe(1);
    expect(state.todos).toHaveLength(3);
    expect(state.todos.filter((todo) => todo.done)).toHaveLength(1);
  });

  it("never lets rapid purchases overspend the coin balance", () => {
    const store = createStore({ coins: 5 });

    for (let i = 0; i < 10; i += 1) {
      store.dispatch(buyFood());
    }

    expect(store.getState().game).toMatchObject({ coins: 1, food: 2 });
  });

  it("does not change coins or food when the user cannot afford food", () => {
    const store = createStore({ coins: 1, food: 0 });

    store.dispatch(buyFood());

    expect(store.getState().game).toMatchObject({ coins: 1, food: 0 });
  });

  it("never consumes the same food twice", () => {
    const store = createStore({ coins: 4, food: 2 });

    store.dispatch(feedPet());
    expect(store.getState().game).toMatchObject({ coins: 4, food: 1 });

    for (let i = 0; i < 4; i += 1) {
      store.dispatch(feedPet());
    }

    expect(store.getState().game).toMatchObject({ coins: 4, food: 0 });
  });

  it("does not change anything when there is no food to feed", () => {
    const store = createStore({ coins: 4, food: 0 });

    store.dispatch(feedPet());

    expect(store.getState().game).toMatchObject({ coins: 4, food: 0 });
  });
});