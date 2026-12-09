import { configureStore, createSlice } from "@reduxjs/toolkit";

/** Food always costs this many coins. */
export const FOOD_COST = 2;

export const TODO_SEED = [
  { id: "make-the-bed", title: "Make the bed", icon: "bed" },
  { id: "wash-the-dishes", title: "Wash the dishes", icon: "dishes" },
  { id: "water-the-plants", title: "Water the plants", icon: "plant" },
];

export const createInitialGameState = () => {
  return {
    coins: 0,
    food: 0,
    todos: TODO_SEED.map((todo) => ({ ...todo, done: false })),
  };
};

const gameSlice = createSlice({
  name: "game",
  initialState: createInitialGameState(),
  reducers: {
    /**
     * A to-do pays exactly one coin, the first time it is completed.
     * Tapping a finished to-do again is a no-op, and the row stays visible.
     */
    completeTodo: (state, action) => {
      const todo = state.todos.find((item) => item.id === action.payload);
      if (!todo || todo.done) return;

      todo.done = true;
      state.coins += 1;
    },

    /**
     * The affordability check lives in the reducer, so even a burst of
     * dispatches can never take the balance below zero.
     */
    buyFood: (state) => {
      if (state.coins < FOOD_COST) return;

      state.coins -= FOOD_COST;
      state.food += 1;
    },

    /** Feeding is a no-op when the bowl is empty, so food can't go negative. */
    feedPet: (state) => {
      if (state.food < 1) return;

      state.food -= 1;
    },
  },
});

export const { completeTodo, buyFood, feedPet } = gameSlice.actions;
export const gameReducer = gameSlice.reducer;

export const selectGame = (state) => state.game;

/** Build a fresh store (handy for tests) with optional game-state overrides. */
export const createStore = (preloadedGameState) => {
  return configureStore({
    reducer: { game: gameReducer },
    preloadedState: preloadedGameState
      ? { game: { ...createInitialGameState(), ...preloadedGameState } }
      : undefined,
  });
};

export const store = createStore();
