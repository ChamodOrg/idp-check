Feature: F1 Notes

  @story-F1.1
  Rule: A signed-in member can save a note made of plain text

    Scenario: Saving a note
      Given Maya the member has no notes
      When Maya saves the note "Move Thursday standup to 9:30"
      Then Maya's notes contain exactly one note with the text "Move Thursday standup to 9:30"

    @negative
    Scenario: An empty note is refused
      Given Maya the member has no notes
      When Maya tries to save a note with no text
      Then Maya's notes still contain no notes

  @story-F1.2
  Rule: A member sees their own notes in one list, newest first, with full text

    Scenario: Notes are listed newest first
      Given Maya the member has saved "Offsite ideas" and then "Vendor call follow-up"
      When Maya opens her notes
      Then "Vendor call follow-up" is listed above "Offsite ideas"
      And each note shows its full text

  @story-F1.3
  Rule: A member never sees another member's notes

    @negative
    Scenario: Another member's note is not listed
      Given Ravi the member has saved "Quote arrives Monday"
      And Maya the member has no notes
      When Maya opens her notes
      Then Maya's notes contain no notes
