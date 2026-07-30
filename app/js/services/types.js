/**
 * YouTube 2 — data shapes.
 *
 * These are the wire shapes. They are written as if they came back from a real
 * HTTP API: opaque string IDs, ISO-8601 timestamps, cursor-paginated lists.
 * The mock provider must produce exactly these; a future HTTP provider must too.
 *
 * @module services/types
 */

/**
 * Every list endpoint returns this. Never a bare array — a bare array has
 * nowhere to put a cursor when this goes online.
 * @template T
 * @typedef {object} Page
 * @property {T[]} items
 * @property {string|null} nextCursor  Opaque. Pass back as `cursor` for the next page.
 * @property {number} total            Total matching records, not page size.
 */

/**
 * @typedef {object} Category
 * @property {string} id            e.g. "cat_gaming"
 * @property {string} name
 * @property {string} emoji
 * @property {string} colorToken    CSS custom property name, e.g. "--cat-gaming"
 */

/**
 * @typedef {object} ThumbArt
 * Procedural thumbnail description. This build ships no image assets, so the
 * server sends a recipe instead of a URL. A real backend would send `url`
 * instead and the renderer prefers `url` when present.
 * @property {string} [url]
 * @property {string} bg            CSS background (gradient or colour)
 * @property {string} [accent]      CSS overlay background
 * @property {string} ink           Text colour
 * @property {string} caption       Big overlaid thumbnail text
 * @property {number} [fontSize]
 */

/**
 * @typedef {object} Channel
 * @property {string} id            "chn_..."
 * @property {string} handle        "@greasyfreak"
 * @property {string} name
 * @property {ThumbArt} avatar
 * @property {ThumbArt} [banner]
 * @property {number} subscriberCount
 * @property {number} videoCount
 * @property {string} description
 * @property {string} joinedAt      ISO-8601
 * @property {boolean} isSubscribed
 * @property {string|null} clubId   Channel Club, if the creator has one
 */

/**
 * @typedef {object} Video
 * @property {string} id            "vid_..."
 * @property {string} title
 * @property {string} description
 * @property {number} durationSec
 * @property {ThumbArt} thumb
 * @property {string} channelId
 * @property {Channel} [channel]    Denormalised for list rendering
 * @property {string} categoryId
 * @property {number} viewCount
 * @property {number} likeCount
 * @property {number} dislikeCount
 * @property {string} publishedAt   ISO-8601
 * @property {boolean} isExclusive  YouTube 2 exclusive
 * @property {boolean} isLiked
 * @property {boolean} isSaved
 * @property {number} [progressSec] Viewer's resume position, when known
 * @property {string} [mediaUrl]    Local media file, when one exists
 */

/**
 * @typedef {object} Recommendation
 * @property {Video} video
 * @property {string} reason        Display copy: "Because 3 friends watched this"
 * @property {string[]} friendIds   Who drove it — the UI may show their avatars
 */

/**
 * @typedef {'online'|'watching'|'paused'|'party'|'offline'} PresenceStatus
 */

/**
 * @typedef {object} User
 * @property {string} id            "usr_..."
 * @property {string} handle
 * @property {string} displayName
 * @property {ThumbArt} avatar
 * @property {string} bio
 * @property {string} joinedAt
 * @property {boolean} isVIP
 * @property {string|null} channelId  Their channel, if they have one
 * @property {number} friendCount
 * @property {boolean} shareWatchActivity  Opt-in: broadcast what they're watching
 * @property {string[]} publicPlaylistIds
 * @property {boolean} showSubscriptions
 */

/**
 * @typedef {object} Presence
 * @property {string} userId
 * @property {PresenceStatus} status
 * @property {string|null} videoId      What they're watching, if sharing
 * @property {Video} [video]            Denormalised
 * @property {string|null} partyId      Party they're in, if any
 * @property {number} [positionSec]
 * @property {string} updatedAt
 */

/**
 * @typedef {object} Friend
 * @property {User} user
 * @property {Presence} presence
 * @property {string} friendsSince
 * @property {'contacts'|'search'|'suggested'} source
 */

/**
 * @typedef {object} FriendRequest
 * @property {string} id
 * @property {User} user
 * @property {'incoming'|'outgoing'} direction
 * @property {string} createdAt
 */

/**
 * @typedef {object} Message
 * @property {string} id            "msg_..."
 * @property {string} chatId
 * @property {string} authorId
 * @property {User} [author]
 * @property {string} text
 * @property {string|null} videoId  Inline video share
 * @property {Video} [video]
 * @property {string} createdAt
 * @property {Record<string,string[]>} [reactions]  emoji -> userIds
 */

/**
 * @typedef {object} Chat
 * @property {string} id            "cht_..."
 * @property {'direct'|'group'} kind
 * @property {string} name          Group name, or the other participant's name
 * @property {string[]} memberIds
 * @property {User[]} [members]
 * @property {number} memberLimit   30 standard, higher with VIP
 * @property {Message|null} lastMessage
 * @property {number} unreadCount
 * @property {string} updatedAt
 */

/**
 * @typedef {object} PartyParticipant
 * @property {string} userId
 * @property {User} [user]
 * @property {boolean} isHost
 * @property {boolean} cameraOn
 * @property {boolean} micOn
 * @property {string} joinedAt
 */

/**
 * Per-viewer settings. These are LOCAL — they are never sent to other
 * participants and never affect anyone else's playback. Only `positionSec` and
 * `playing` are shared state.
 * @typedef {object} PartyLocalSettings
 * @property {boolean} captions
 * @property {string} captionLanguage
 * @property {'auto'|'144p'|'360p'|'480p'|'720p'|'1080p'|'1440p'|'2160p'} quality
 * @property {string} filter        Filter id, "none" when off
 * @property {number} volume        0..1
 * @property {number} playbackRate
 */

/**
 * @typedef {object} Party
 * @property {string} id            "pty_..."
 * @property {string} name
 * @property {string} hostId
 * @property {string} videoId
 * @property {Video} [video]
 * @property {PartyParticipant[]} participants
 * @property {number} participantLimit  30 standard
 * @property {number} positionSec       Shared playhead
 * @property {boolean} playing          Shared transport
 * @property {string} startedAt
 * @property {Message[]} [chat]
 */

/**
 * @typedef {object} Bounty
 * @property {string} id            "bty_..."
 * @property {string} clubId
 * @property {string} title
 * @property {string} description
 * @property {string} authorId
 * @property {User} [author]
 * @property {number} votes
 * @property {boolean} hasVoted
 * @property {'active'|'completed'} status
 * @property {string|null} fulfilledVideoId
 * @property {string} createdAt
 */

/**
 * @typedef {object} Club
 * @property {string} id            "clb_..."
 * @property {string} channelId
 * @property {Channel} [channel]
 * @property {string} name
 * @property {string} description
 * @property {number} memberCount
 * @property {number} onlineCount
 * @property {boolean} isMember
 * @property {ThumbArt} [banner]
 */

/**
 * @typedef {object} Achievement
 * @property {string} id            "ach_..."
 * @property {'viewer'|'creator'} system
 * @property {string} name
 * @property {string} description
 * @property {string} emoji
 * @property {'bronze'|'silver'|'gold'|'platinum'} tier
 * @property {number} progress      0..1
 * @property {number} current
 * @property {number} target
 * @property {string|null} unlockedAt
 * @property {boolean} isSecret
 */

/**
 * @typedef {object} Playlist
 * @property {string} id
 * @property {string} name
 * @property {ThumbArt} thumb
 * @property {number} videoCount
 * @property {boolean} isPublic
 * @property {string[]} videoIds
 */

/**
 * @typedef {object} Reaction
 * @property {string} id            "rct_..."
 * @property {string} videoId
 * @property {string} authorId
 * @property {User} [author]
 * @property {number} atSec         Timeline position
 * @property {string} emoji
 * @property {string} note          May be empty
 * @property {string} createdAt
 */

/**
 * @typedef {object} Prefs
 * @property {string} backgroundId      Home background preset id, or "custom"
 * @property {string|null} backgroundUrl  Data URL when the user uploaded one
 * @property {number} backgroundScrim   0..1 legibility scrim strength
 * @property {'teal'|'gold'|'classic'} theme
 * @property {string} defaultFilter
 * @property {boolean} captionsOn
 * @property {string} quality
 * @property {boolean} reduceMotion
 * @property {boolean} shareWatchActivity
 */

/**
 * @typedef {object} Entitlements
 * @property {boolean} isVIP
 * @property {string|null} vipSince
 * @property {string[]} features    Capability ids unlocked, e.g. "chat.largeGroups"
 * @property {number} groupChatLimit
 */

/**
 * @typedef {object} Notification
 * @property {string} id
 * @property {'friend'|'party'|'club'|'reaction'|'achievement'|'upload'} kind
 * @property {string} text
 * @property {string} href
 * @property {boolean} read
 * @property {string} createdAt
 */

export {};
