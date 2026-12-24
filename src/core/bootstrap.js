// All state, event, journal and UI bindings must exist before save migration.
// Milestones may save the game, so grant them only after a complete restore.
load();
setupTutorialBeastDelay();
if(BOSS_PREVIEW) setupGuardianCaves();
initAllBuildSites();
initializeJournal();
if(HAS_SAVE_AT_BOOT) backfillMilestones();
renderPrologue();
