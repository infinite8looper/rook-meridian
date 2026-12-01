# Uncompressed campaign rebuild

The acceptance target is the complete original experience with renamed identities and expanded content. The existing abridged `ClassicStory` is a prototype, not an acceptable final campaign. Content added elsewhere cannot compensate for omitted scenes or gameplay.

## Required evidence for each chapter

Create a reference ledger covering every scene, conversation, travel leg, trigger, encounter, objective change, failure/recovery path, landing/relaunch, reward and progression gate. Record source timestamps, participating characters, locations, entry/exit conditions and the corresponding implementation. Mark unverified details explicitly. Watch entire segments in sequence; isolated frames and speedrun shortcuts cannot establish pacing.

For each recurring character, track what they know at each point, their history and motives, relationships and loyalties, what they reveal or conceal, and how the player's relationship with them changes. Write original dialogue that carries those events and character functions. Stage interactions during travel, briefings, encounters and downtime; bios are supplementary. Record voices after the scenes and performances work, rather than locking a thin script into hundreds of audio files.

Verification must play the whole chapter with actual travel, conversations, combat, failures/checkpoints and progression. Automated stage-completion tests remain useful regression checks but are not proof of narrative, pacing or challenge parity.

## Character and interaction acceptance

A recurring character needs more than a distinctive voice and a briefing role. For each character, author a continuity sheet with their life before the opening, present obligations, private motive, loyalties, contradictions, and relationships with other cast members. Separate author-only truth from what Rook and each companion currently know; later revelations must not leak into early scenes.

Map those facts to playable encounters, not just reference prose:

- First meetings establish a personal concern as well as the immediate job.
- Travel conversations, port visits and post-mission downtime develop relationships at their own pace, with sufficient space between exchanges.
- Companions speak to one another, disagree, joke, withhold information and reconcile; they do not only address the player.
- Later scenes acknowledge shared events, losses, promises and changed loyalties. If optional player choices are added, subsequent reactions must honor them without replacing the complete baseline story.
- Major revelations have setup and consequences. A new biography paragraph does not count as a revealed backstory.
- Each conversation has a location, participants, a reason to happen now, staging, interruption/resumption rules and a defined place in the mission timeline.

The implementation needs stable character and scene identifiers, separate campaign continuity, saved event/knowledge state, and replay-safe scene effects. Loading a checkpoint must restore the corresponding relationships and knowledge; repeating a scene must not grant repeated relationship changes. Presentation skips must preserve required story consequences while keeping dialogue accessible for later review.

Acceptance requires watching and playing these interactions in sequence, checking motivation and continuity as well as technical triggers. These are requirements for the rebuild, not features already present in the current script.

## Mission 1: confirmed compression in the current code

`src/classic-campaign.js` currently reduces the first chapter to six actions: departure scan, one attacker, a timed escort, two raiders, one platform and docking. There is no corresponding second sortie, rescue sequence or staged base assault.

Reference walkthroughs describe docking at Pittsburgh followed by another launch, a patrol/search assignment, aid to prison ship XT-19, a damaged Beta 4 pursued by five Rogues, further investigation and a supported base assault. These are distinct sequences, not interchangeable kill-count increases. [Mission 1 reference](https://freelancer.fandom.com/wiki/Mission_1), [walkthrough](https://swat-portal.com/forum/cms/wiki/freelancer/walkthrough/).

The current simulation also completes an escort after a short timer and creates objectives near the player. Rebuilding the script alone will not restore the experience: mission actors need persistent identities, authored routes and formations, staged reinforcements, radio sequencing, landing/relaunch continuation and reference-backed progression/failure rules.

## Footage audit status

The selected [unmodified longplay](https://www.youtube.com/watch?v=lZLymo573F8) and [first-flight footage](https://www.youtube.com/watch?v=ZRWW06eDjhY) remain the starting references. Earlier work sampled short visual segments only. That is not a full mission/story review. This rebuild has not yet verified a complete event-by-event video ledger; exact counts, triggers, dialogue beats and timing must be checked before claiming them implemented.

## Implementation order

1. Complete Mission 1 reference ledger and character-interaction map.
2. Implement the mission primitives required by those verified events, preserving actors and world travel rather than teleporting to short encounters.
3. Rebuild and play both Mission 1 sorties, including the intermediate landing and continuation.
4. Continue through every original chapter and intermission using the same evidence standard.
5. Integrate expanded missions and equipment into that complete progression without removing the original content.
