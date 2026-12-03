Feature: F2 Admin note review

  @story-F2.1
  Rule: An admin sees every member's notes in one list, newest first, with author and full text

    Scenario: Notes from two members appear together
      Given Maya the member has saved "Offsite ideas"
      And Ravi the member has then saved "Quote arrives Monday"
      When Ana the admin opens all notes
      Then "Quote arrives Monday" by Ravi is listed above "Offsite ideas" by Maya
      And each note shows its full text

  @story-F2.1
  Rule: Only an admin can open the list of all notes

    @negative
    Scenario: A member cannot open all notes
      Given Maya the member is signed in
      When Maya tries to open the list of all notes
      Then no notes from other members are shown to Maya

  @story-F2.2
  Rule: An admin reads notes but cannot change them

    @negative
    Scenario: No way to edit or delete a note
      Given Maya the member has saved "Offsite ideas"
      When Ana the admin opens all notes
      Then "Offsite ideas" can be read but not edited or deleted
