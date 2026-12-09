import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import catImage from "./assets/cat.svg";
import {
  ArrowIcon,
  BedIcon,
  BowlIcon,
  CheckIcon,
  CoinIcon,
  DishesIcon,
  FishIcon,
  PawIcon,
  PlantIcon,
} from "./components/Icons.jsx";
import NotificationDialog from "./components/NotificationDialog.jsx";
import { PET_NAME_MAX_LENGTH, useApp } from "./context/AppContext.jsx";
import {
  FOOD_COST,
  buyFood,
  completeTodo,
  feedPet,
  selectGame,
} from "./store.js";

const TASK_ICONS = {
  bed: BedIcon,
  dishes: DishesIcon,
  plant: PlantIcon,
};

const supplyHint = ({ coins, food, doneCount, total }) => {
  switch (true) {
    case food > 0:
      return "A snack is ready. Feeding uses 1 food — tap “Feed cat.”";
    case coins >= FOOD_COST:
      return "You can afford a snack. Buy food, then feed your cat.";
    case doneCount === total:
      return "All chores are done. No more coins can be earned this session.";
    default:
      return "Complete a chore to earn 1 coin. Two coins buy 1 food.";
  }
};

const petSpeech = ({ petName, coins, food, doneCount, total }) => {
  switch (true) {
    case !petName:
      return "Name me, then let’s earn a snack!";
    case food > 0:
      return "I can smell something tasty. Feed me?";
    case coins >= FOOD_COST:
      return "Two coins? That smells like snack money.";
    case doneCount === total:
      return "All chores done. I’m so proud of us.";
    default:
      return "One little chore closer to a snack.";
  }
};

const App = () => {
  const dispatch = useDispatch();
  const store = useStore();
  const { petName, namePet, notify } = useApp();
  const { coins, food, todos } = useSelector(selectGame);
  const [nameDraft, setNameDraft] = useState("");
  const [fedPulse, setFedPulse] = useState(0);
  const petHeadingRef = useRef(null);

  useEffect(() => {
    if (petName) petHeadingRef.current?.focus();
  }, [petName]);

  const total = todos.length;
  const doneCount = todos.filter((todo) => todo.done).length;
  const progress = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  const handleName = (event) => {
    event.preventDefault();
    if (namePet(nameDraft)) setNameDraft("");
  };

  const handleComplete = (todoId) => {
    // The reducer enforces "one coin per to-do, ever" even on repeat taps.
    dispatch(completeTodo(todoId));
  };

  const handleBuy = () => {
    // Read the live store rather than the render snapshot so a rapid burst of
    // clicks can never spend the same coins twice.
    const current = store.getState().game;
    const allDone = current.todos.every((todo) => todo.done);
    const earningHint = allDone
      ? "All to-dos are already complete, so no more coins can be earned this session."
      : "Complete a to-do to earn a coin.";

    if (current.coins < FOOD_COST) {
      notify({
        tone: "warning",
        icon: "coin",
        eyebrow: "The pantry says no",
        title: "Not enough coins",
        message: `Food costs ${FOOD_COST} coins and you have ${current.coins}. ${earningHint} This tap did not change anything.`,
        dismissLabel: "Back to chores",
      });
      return;
    }

    dispatch(buyFood());
  };

  const handleFeed = () => {
    const current = store.getState().game;
    const allDone = current.todos.every((todo) => todo.done);
    const foodHint =
      current.coins >= FOOD_COST
        ? `Food costs ${FOOD_COST} coins — buy food first.`
        : allDone
          ? `All to-dos are already complete and you have ${current.coins} coin${current.coins === 1 ? "" : "s"}, so you can't afford food this session.`
          : `Food costs ${FOOD_COST} coins — complete a to-do to earn coins, then buy food.`;

    if (current.food < 1) {
      notify({
        tone: "warning",
        icon: "bowl",
        eyebrow: "Empty bowl",
        title: "You have no food",
        message: `Feeding takes 1 food, and you have none. ${foodHint} This tap did not change anything.`,
        dismissLabel: "Okay",
      });
      return;
    }

    dispatch(feedPet());
    setFedPulse((count) => count + 1);

    const coinSummary =
      current.coins === 0
        ? "Your coins stayed untouched."
        : `You kept all ${current.coins} coin${current.coins === 1 ? "" : "s"}.`;

    notify({
      tone: "success",
      icon: "fish",
      eyebrow: "Nom nom nom",
      title: "Your pet ate the food!",
      message: `${petName || "Your cat"} licked the bowl clean. That used 1 food. ${coinSummary}`,
      dismissLabel: "Happy purr",
    });
  };

  return (
    <>
      <div className="app-shell">
        <header className="site-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <PawIcon />
            </span>
            <span className="brand-copy">
              <span className="brand-name">Task Pet</span>
              <span className="brand-tagline">Tiny chores. One happy cat.</span>
            </span>
          </div>
          <p className="reset-pill">
            <span className="reset-dot" aria-hidden="true" />
            Resets when you close or refresh the tab
          </p>
        </header>

        <main>
          <section className="intro" aria-labelledby="page-title">
            <div>
              <p className="eyebrow">A small game about small wins</p>
              <h1 id="page-title" className="intro-title">
                Small chores.
                <br />
                <em>Happy purrs.</em>
              </h1>
            </div>
            <p className="intro-copy">
              Check off a to-do to earn <strong>1 coin</strong>. Trade{" "}
              <strong>2 coins</strong> for a snack, then feed your cat. That’s
              the whole game.
            </p>
          </section>

          <div className="game-grid">
            <article className="card pet-card" aria-labelledby="pet-title">
              <div className="pet-card-head">
                <div className="pet-identity">
                  <p className="eyebrow">
                    {petName ? "Your companion" : "Meet your companion"}
                  </p>
                  <h2
                    id="pet-title"
                    ref={petHeadingRef}
                    tabIndex={petName ? -1 : undefined}
                  >
                    {petName || "Name your cat"}
                  </h2>
                  <p className="pet-subtitle">
                    {petName
                      ? "Professional snack supervisor."
                      : "Every good cat deserves a good name."}
                  </p>
                </div>

                <div
                  className="stats"
                  aria-label="Your supplies"
                  aria-live="polite"
                >
                  <div className="stat-card">
                    <span
                      className="stat-icon stat-icon-coin"
                      aria-hidden="true"
                    >
                      <CoinIcon />
                    </span>
                    <span className="stat-copy">
                      <strong data-testid="coin-balance">{coins}</strong>
                      <span>Coins</span>
                    </span>
                  </div>
                  <div className="stat-card">
                    <span
                      className="stat-icon stat-icon-food"
                      aria-hidden="true"
                    >
                      <BowlIcon />
                    </span>
                    <span className="stat-copy">
                      <strong data-testid="food-count">{food}</strong>
                      <span>Food</span>
                    </span>
                  </div>
                </div>
              </div>

              {!petName ? (
                <form className="name-form" onSubmit={handleName}>
                  <label htmlFor="cat-name">Name your cat</label>
                  <div className="name-row">
                    <input
                      id="cat-name"
                      type="text"
                      value={nameDraft}
                      onChange={(event) => setNameDraft(event.target.value)}
                      placeholder="e.g. Mochi"
                      maxLength={PET_NAME_MAX_LENGTH}
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      className="button button-name"
                      disabled={!nameDraft.trim()}
                    >
                      Name my cat
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="pet-stage">
                <p className="speech-bubble">
                  {petSpeech({ petName, coins, food, doneCount, total })}
                </p>
                <img
                  key={fedPulse}
                  className="pet-image"
                  src={catImage}
                  alt={
                    petName
                      ? `${petName} the cat sitting beside a food bowl`
                      : "A cheerful cat sitting beside a food bowl"
                  }
                />
              </div>

              <div className="pet-actions">
                <button
                  type="button"
                  className="button button-buy"
                  onClick={handleBuy}
                >
                  <FishIcon className="button-icon" />
                  <span>Buy food</span>
                  <span className="button-price">
                    <CoinIcon />
                    {FOOD_COST}
                  </span>
                </button>
                <button
                  type="button"
                  className="button button-feed"
                  onClick={handleFeed}
                >
                  <BowlIcon className="button-icon" />
                  <span>Feed cat</span>
                  {food > 0 ? (
                    <span className="food-badge">{food} ready</span>
                  ) : null}
                </button>
              </div>

              <p className="pet-hint">
                {supplyHint({ coins, food, doneCount, total })}
              </p>
            </article>

            <section className="card tasks-card" aria-labelledby="tasks-title">
              <div className="tasks-head">
                <div>
                  <p className="eyebrow">Earn those coins</p>
                  <h2 id="tasks-title">Today’s to-dos</h2>
                </div>
                <span className="count-pill">
                  {doneCount}/{total}
                </span>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Chores completed"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={doneCount}
              >
                <span style={{ width: `${progress}%` }} />
              </div>

              <ul className="task-list">
                {todos.map((todo) => {
                  const TaskIcon = TASK_ICONS[todo.icon] ?? PawIcon;

                  return (
                    <li
                      key={todo.id}
                      className={`task-item${todo.done ? " is-done" : ""}`}
                    >
                      <button
                        type="button"
                        className="task-check"
                        aria-pressed={todo.done}
                        aria-disabled={todo.done}
                        aria-label={`${todo.title} — ${
                          todo.done ? "completed" : "mark complete"
                        }`}
                        onClick={() => handleComplete(todo.id)}
                      >
                        {todo.done ? <CheckIcon /> : null}
                      </button>

                      <span className="task-copy">
                        <span className="task-title">
                          <TaskIcon className="task-emoji" />
                          {todo.title}
                        </span>
                        <span className="task-meta">
                          {todo.done ? "Coin earned" : "Worth 1 coin"}
                        </span>
                      </span>

                      <span
                        className={`task-reward${todo.done ? " is-earned" : ""}`}
                      >
                        <CoinIcon />
                        {todo.done ? "Earned" : "+1"}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="task-footer">
                <span className="task-footer-icon" aria-hidden="true">
                  <ArrowIcon />
                </span>
                <p>
                  Each chore pays once. Finish all three and your coins are
                  still yours to spend.
                </p>
              </div>
            </section>
          </div>
        </main>

        <footer className="site-footer">
          <span>Three chores. Two coins a snack. One happy cat.</span>
          <span className="footer-paw" aria-hidden="true">
            <PawIcon />
          </span>
        </footer>
      </div>
      <NotificationDialog />
    </>
  );
};

export default App;
