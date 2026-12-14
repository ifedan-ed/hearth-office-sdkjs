/*
 * (c) Copyright Ascensio System SIA 2010-2024
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation. In accordance with
 * Section 7(a) of the GNU AGPL its Section 15 shall be amended to the effect
 * that Ascensio System SIA expressly excludes the warranty of non-infringement
 * of any third-party rights.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR  PURPOSE. For
 * details, see the GNU AGPL at: http://www.gnu.org/licenses/agpl-3.0.html
 *
 * The  interactive user interfaces in modified source and object code versions
 * of the Program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU AGPL version 3.
 *
 * All the Product's GUI elements, including illustrations and icon sets, as
 * well as technical writing content are licensed under the terms of the
 * Creative Commons Attribution-ShareAlike 4.0 International. See the License
 * terms at http://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 */

$(function () {
	
	let PluginsApi = AscTest.Editor;
	
	let logicDocument = AscTest.CreateLogicDocument();
	logicDocument.RemoveFromContent(0, logicDocument.GetElementsCount(), false);
	
	function MoveToNewParagraph()
	{
		let p = AscTest.CreateParagraph();
		logicDocument.AddToContent(logicDocument.GetElementsCount(), p);
		p.SetThisElementCurrent();
		return p;
	}
	
	QUnit.module("Test plugins api");
	
	QUnit.test("Test work with addin fields", function (assert)
	{
		MoveToNewParagraph();
		
		assert.strictEqual(PluginsApi.pluginMethod_GetAllAddinFields().length, 0, "Check addin fields in empty document");
		
		MoveToNewParagraph();
		PluginsApi.pluginMethod_AddAddinField({"Value" : "Test addin", "Content" : 123});
		
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields(),
			[
				{"FieldId" : "1", "Value" : "Test addin", "Content" : "123"}
			],
			"Add addin field and check get function");
		
		MoveToNewParagraph();
		assert.strictEqual(logicDocument.GetAllFields().length, 1, "Check the number of all fields");
		logicDocument.AddFieldWithInstruction("PAGE");
		assert.strictEqual(logicDocument.GetAllFields().length, 2, "Add PAGE field and check the number of all fields");
		
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields().length, 1, "Check the number of addin fields");
		
		MoveToNewParagraph();
		PluginsApi.pluginMethod_AddAddinField({"Value" : "Addin №2", "Content" : "This is the second addin field"});
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields(),
			[
				{"FieldId" : "1", "Value" : "Test addin", "Content" : "123"},
				{"FieldId" : "3", "Value" : "Addin №2", "Content" : "This is the second addin field"}
			],
			"Add addin field and check get function");
		
		PluginsApi.pluginMethod_UpdateAddinFields(
			[
				{"FieldId" : "1", "Value" : "Addin №1", "Content" : "This is the first addin field"},
			],
			"Add addin field and check get function");
		
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields(),
			[
				{"FieldId" : "1", "Value" : "Addin №1", "Content" : "This is the first addin field"},
				{"FieldId" : "3", "Value" : "Addin №2", "Content" : "This is the second addin field"}
			],
			"Change the first adding and check get function");
		
		PluginsApi.pluginMethod_SelectAddinField("1");
		assert.strictEqual(logicDocument.GetSelectedText(), "This is the first addin field", "Check addin field selection");
		
		PluginsApi.pluginMethod_SelectAddinField("25");
		assert.strictEqual(logicDocument.GetSelectedText(), "This is the first addin field", "Check addin field selection");
		
		PluginsApi.pluginMethod_SelectAddinField("3");
		assert.strictEqual(logicDocument.GetSelectedText(), "This is the second addin field", "Check addin field selection");
		
		logicDocument.RemoveFromContent(1, 1);
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields(),
			[
				{"FieldId" : "3", "Value" : "Addin №2", "Content" : "This is the second addin field"}
			],
			"Remove the paragraph with the first field and check get addin function");
		
		PluginsApi.pluginMethod_RemoveAddinField("3");
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields(),
			[],
			"Remove the first add-in field");
		
	});

	// Hearth (fork): a field's result given as formatted paragraphs (a
	// bibliography of several entries, as the citations add-in writes it).
	// The field must keep its begin, separate and end characters across the
	// paragraphs, as Word and Zotero write it, through the first write, a
	// refresh with more entries and one with fewer.
	QUnit.test("Test an addin field whose result is several paragraphs", function (assert)
	{
		// One line per paragraph: field characters as {, | and }, the
		// instruction in [ ], text as it stands, and the paragraph's
		// indents (left and first line, in twips) after a #.
		function Structure()
		{
			let lines = [];
			for (let index = 0, count = logicDocument.GetElementsCount(); index < count; ++index)
			{
				let paragraph = logicDocument.GetElement(index);
				let line = "";
				let inInstruction = false;
				paragraph.CheckRunContent(function(run)
				{
					for (let pos = 0; pos < run.Content.length; ++pos)
					{
						let item = run.Content[pos];
						if (para_FieldChar === item.Type)
						{
							if (inInstruction)
							{
								line += "]";
								inInstruction = false;
							}
							line += item.IsBegin() ? "{" : (item.IsSeparate() ? "|" : "}");
						}
						else if (para_InstrText === item.Type)
						{
							if (!inInstruction)
								line += "[";
							inInstruction = true;
							line += String.fromCodePoint(item.GetCodePoint());
						}
						else if (para_Text === item.Type || para_Space === item.Type)
						{
							line += String.fromCodePoint(item.GetCodePoint());
						}
						else if (para_NewLine === item.Type)
						{
							line += "\\n";
						}
					}
				});
				let ind = paragraph.GetDirectParaPr().Ind;
				if (ind && (undefined !== ind.Left || undefined !== ind.FirstLine))
					line += "#" + Math.round((ind.Left || 0) * 1440 / 25.4) + "," + Math.round((ind.FirstLine || 0) * 1440 / 25.4);
				lines.push(line);
			}
			return lines;
		}
		
		function Entry(text, italic)
		{
			return {"Runs" : [{"Text" : text}, {"Text" : italic, "Italic" : true}], "IndLeft" : 720, "IndFirstLine" : -720};
		}
		
		// The add-in field the cursor's document holds, checked whole: one
		// field, valid, its begin and end characters in use (a begin
		// character out of use is what shows the instruction as text).
		function CheckOneField(message)
		{
			logicDocument.Recalculate();
			let fields = logicDocument.GetAllAddinFields();
			assert.strictEqual(fields.length, 1, message + ": one add-in field");
			if (1 !== fields.length)
				return null;
			let field = fields[0];
			assert.ok(field.IsValid(), message + ": the field is valid");
			assert.ok(field.GetBeginChar().IsUse() && field.GetSeparateChar().IsUse() && field.GetEndChar().IsUse(), message + ": its begin, separate and end are in use");
			assert.strictEqual(field.GetInstruction().GetValue(), instruction, message + ": the instruction");
			return field;
		}
		
		AscTest.ClearDocument();
		let p = MoveToNewParagraph();
		AscTest.EnterText("Text");
		MoveToNewParagraph();
		
		// A Zotero bibliography's instruction is longer than one 255
		// character run.
		let instruction = "ZOTERO_BIBL " + JSON.stringify({"uncited" : [], "omitted" : [], "custom" : [], "note" : "x".repeat(300)}) + " CSL_BIBLIOGRAPHY";
		PluginsApi.pluginMethod_AddAddinField({"Value" : instruction, "Content" : " ", "Paragraphs" : [{"Runs" : [{"Text" : " "}]}]});
		let field = CheckOneField("Insert");
		let fieldId = field ? field.GetFieldId() : "";
		let instr = "[ ADDIN " + instruction + " ]";
		assert.deepEqual(Structure(), ["Text", "{" + instr + "| }"], "Insert: the field in a paragraph of its own");
		
		// Three entries or more written over the placeholder in one step:
		// the field's end mark moves on at every paragraph break (the
		// engine lost the field's start from the third paragraph on).
		PluginsApi.pluginMethod_UpdateAddinFields([{"FieldId" : fieldId, "Value" : instruction, "Paragraphs" : [Entry("1. Ada A. ", "Journal One"), Entry("2. Bob B. ", "Journal Two"), Entry("3. Cy C. ", "Journal Three"), Entry("4. Di D. ", "Journal Four")]}]);
		CheckOneField("Four entries");
		assert.deepEqual(Structure(),
			["Text", "{" + instr + "|1. Ada A. Journal One#720,-720", "2. Bob B. Journal Two#720,-720", "3. Cy C. Journal Three#720,-720", "4. Di D. Journal Four}#720,-720"],
			"Four entries: a paragraph each, with a hanging indent, the field from the first to the last");
		
		PluginsApi.pluginMethod_UpdateAddinFields([{"FieldId" : fieldId, "Paragraphs" : [Entry("1. Ada A. ", "Journal One"), Entry("2. Bob B. ", "Journal Two")]}]);
		CheckOneField("Two entries");
		assert.deepEqual(Structure(),
			["Text", "{" + instr + "|1. Ada A. Journal One#720,-720", "2. Bob B. Journal Two}#720,-720"],
			"Two entries: a refresh with fewer entries leaves no empty paragraph behind");
		
		PluginsApi.pluginMethod_UpdateAddinFields([{"FieldId" : fieldId, "Value" : instruction, "Paragraphs" : [Entry("1. Ada A. ", "Journal One"), Entry("2. Bob B. ", "Journal Two"), Entry("3. Cy C. ", "Journal Three")]}]);
		CheckOneField("Three entries");
		assert.deepEqual(Structure(),
			["Text", "{" + instr + "|1. Ada A. Journal One#720,-720", "2. Bob B. Journal Two#720,-720", "3. Cy C. Journal Three}#720,-720"],
			"Three entries: a refresh over a result of several paragraphs");
		
		PluginsApi.pluginMethod_UpdateAddinFields([{"FieldId" : fieldId, "Paragraphs" : [{"Runs" : [{"Text" : "Ada, A. (2020). "}, {"Text" : "Journal One", "Italic" : true}], "IndLeft" : 720, "IndFirstLine" : -720}]}]);
		CheckOneField("One entry");
		assert.deepEqual(Structure(),
			["Text", "{" + instr + "|Ada, A. (2020). Journal One}#720,-720"],
			"One entry: a style change from several paragraphs back to one");
		
		let italic = null;
		logicDocument.GetElement(1).CheckRunContent(function(run)
		{
			if (-1 !== run.GetText().indexOf("Journal One"))
				italic = run.Get_CompiledPr(false).Italic;
		});
		assert.strictEqual(italic, true, "One entry: the journal stays italic");
		
		// The field is still the same one, and its result reads as its text.
		PluginsApi.pluginMethod_UpdateAddinFields([{"FieldId" : fieldId, "Paragraphs" : [Entry("1. Ada A. ", "Journal One"), Entry("2. Bob B. ", "Journal Two")]}]);
		CheckOneField("Two entries again");
		assert.deepEqual(PluginsApi.pluginMethod_GetAllAddinFields().map(function(f) { return f.FieldId; }), [fieldId], "Two entries again: the same field");
		
		// Undo walks back through every change and leaves the field whole.
		logicDocument.Document_Undo();
		CheckOneField("Undo");
		assert.deepEqual(Structure(),
			["Text", "{" + instr + "|Ada, A. (2020). Journal One}#720,-720"],
			"Undo: the one-entry result is back");
	});
	
	QUnit.test("Test addin fields in header/footer", function (assert)
	{
		AscTest.ClearDocument();
		MoveToNewParagraph();

		let sectPr = logicDocument.GetFinalSectPr();
		let header = AscTest.CreateDefaultHeader(sectPr);
		header.Set_CurrentElement(false, 0);
		
		logicDocument.Set_DocumentDefaultTab(35.45);

		let addinFieldData = {"FieldId": "1", "Value": "Addin №1", "Content": "This is the first addin field"};
		PluginsApi.pluginMethod_AddAddinField(addinFieldData);

		logicDocument.RemoveSelection();
		logicDocument.Document_UpdateInterfaceState();

		let fields = PluginsApi.pluginMethod_GetAllAddinFields();
		assert.strictEqual(fields.length, 1, "Check one addin field in header");
		assert.strictEqual(fields[0].Value, "Addin №1", "Check Value");
		assert.strictEqual(fields[0].Content, "This is the first addin field", "Check Content from header field");
	});

	QUnit.test("Test RemoveFieldWrapper", function(assert)
	{
		AscTest.ClearDocument();
		MoveToNewParagraph();
		assert.strictEqual(logicDocument.GetAllFields().length, 0, "Check the number of all fields in the empty document");
		
		MoveToNewParagraph();
		logicDocument.AddFieldWithInstruction("PAGE");
		
		let p = MoveToNewParagraph();
		let field = logicDocument.AddFieldWithInstruction("PAGE");
		assert.strictEqual(logicDocument.GetAllFields().length, 2, "Add two PAGE fields and check count of all fields");
		
		logicDocument.UpdateFields(false);
		
		assert.strictEqual(AscTest.GetParagraphText(p), "1", "Check the text of the third paragraph");
		
		let fieldId = field.GetFieldId();
		PluginsApi.pluginMethod_RemoveFieldWrapper(fieldId);
		assert.strictEqual(logicDocument.GetAllFields().length, 1, "Remove field wrapper from second field and check number of fields");
		assert.strictEqual(AscTest.GetParagraphText(p), "1", "Check the text of the third paragraph");
	});
	
	QUnit.test("Test SetEditingRestrictions", function(assert)
	{
		AscTest.ClearDocument();
		MoveToNewParagraph();
		
		assert.strictEqual(logicDocument.CanEdit(), true, "Check if we can edit new document");
		
		PluginsApi.pluginMethod_SetEditingRestrictions("readOnly");
		assert.strictEqual(logicDocument.CanEdit(), false, "Set read only restriction and check if we can edit document");
		
		// Set to none to pass subsequent tests
		PluginsApi.pluginMethod_SetEditingRestrictions("none");
	});
	
	QUnit.test("Test CurrenWord/CurrentSentence", function(assert)
	{
		AscTest.ClearDocument();
		let p = MoveToNewParagraph();
		AscTest.EnterText("Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.    Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.");
		
		AscTest.MoveCursorToParagraph(p, true);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "Lorem", "Check current word at the start of the paragraph");
		AscTest.MoveCursorRight(false, false, 6);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "ipsum", "Move cursor right(6) and check current word on the left edge of the word");
		AscTest.MoveCursorRight(false, false, 5);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "ipsum", "Move cursor right(5) and check current word on the right edge of the word");
		AscTest.MoveCursorToParagraph(p, false);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), ".", "Check current word at the end of the paragraph");
		AscTest.MoveCursorLeft(false, false, 1);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "laborum", "Move cursor left and check current word");
		
		AscTest.MoveCursorToParagraph(p, true);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(),
			"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
			"Check current sentence at the start of the paragraph");
		
		AscTest.MoveCursorToParagraph(p, false);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(),
			"",
			"Check current sentence at the end of the paragraph");
		
		AscTest.MoveCursorLeft(false, false, 5);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(),
			"Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
			"Move cursor left(5) and check current sentence");
		
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 123);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(),
			"Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
			"Move to the start of the second sentence and check it");
		
		AscTest.ClearDocument();
		p = MoveToNewParagraph();
		AscTest.EnterText("Test text");
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 2);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "Test", "Add new paragraph and check current word");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "Test text", "Check current sentence");
		
		logicDocument.AddFieldWithInstruction("PAGE");
		AscTest.Recalculate();
		AscTest.MoveCursorToParagraph(p, true);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentWord(), "Te", "Add hidden complex field in the middle of word 'Test' and check current word");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "Te1st text", "Check current sentence");
		
		
		AscTest.ClearDocument();
		p = MoveToNewParagraph();
		AscTest.EnterText("Test text");

		AscTest.MoveCursorToParagraph(p, true);
		PluginsApi.pluginMethod_ReplaceCurrentWord("First");
		assert.strictEqual(AscTest.GetParagraphText(p), "First text", "Replace current word at the start of the paragraph");
		
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 2);
		PluginsApi.pluginMethod_ReplaceCurrentWord("Second");
		assert.strictEqual(AscTest.GetParagraphText(p), "Second text", "Replace current word at the second position of the paragraph");
		
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 3);
		PluginsApi.pluginMethod_ReplaceCurrentWord("123", "afterCursor");
		assert.strictEqual(AscTest.GetParagraphText(p), "Sec123 text", "Replace the part of the word after cursor");
		
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 3);
		PluginsApi.pluginMethod_ReplaceCurrentWord("654", "beforeCursor");
		assert.strictEqual(AscTest.GetParagraphText(p), "654123 text", "Replace the part of the word before cursor");
		
		
		AscTest.ClearDocument();
		p = MoveToNewParagraph();
		AscTest.EnterText("The quick brown fox jumps over the lazy dog. The five boxing wizards jump quickly. Eat more of those fresh french loafs and drink a tea!");
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 16);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("entirely"), "The quick brown fox jumps over the lazy dog.", "Check current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("afterCursor"), "fox jumps over the lazy dog.", "Check the right part of the current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("beforeCursor"), "The quick brown ", "Check the left part of the current sentence");
		
		AscTest.MoveCursorRight(false, false, 28);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("entirely"), "The five boxing wizards jump quickly.", "Check current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("afterCursor"), "The five boxing wizards jump quickly.", "Check the right part of the current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("beforeCursor"), "", "Check the left part of the current sentence");
		
		AscTest.MoveCursorToParagraph(p, false);
		AscTest.MoveCursorLeft(false, false, 1);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("entirely"), "Eat more of those fresh french loafs and drink a tea!", "Check current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("afterCursor"), "!", "Check the right part of the current sentence");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence("beforeCursor"), "Eat more of those fresh french loafs and drink a tea", "Check the left part of the current sentence");
		
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 16);
		PluginsApi.pluginMethod_ReplaceCurrentSentence("The slow yellow rabbit jumps over the fluffy cat!", "entirely");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "The five boxing wizards jump quickly.", "Replace first sentence and check next sentence.");
		AscTest.MoveCursorLeft(false, false, 5);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "The slow yellow rabbit jumps over the fluffy cat!", "Check replaced sentence.");
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 58);
		PluginsApi.pluginMethod_ReplaceCurrentSentence("The eight", "beforeCursor");
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "The eight boxing wizards jump quickly.", "Replace left part of the sentence.");
		PluginsApi.pluginMethod_ReplaceCurrentSentence(" relaxing wizards jump slowly.", "afterCursor");
		AscTest.MoveCursorLeft(false, false, 5);
		assert.strictEqual(PluginsApi.pluginMethod_GetCurrentSentence(), "The eight relaxing wizards jump slowly.", "Replace right part of the sentence.");
		
		AscTest.ClearDocument();
		p = MoveToNewParagraph();
		AscTest.EnterText("The quick brown fox jumps over the lazy dog. The five boxing wizards jump quickly. Eat more of those fresh french loafs and drink a tea!");
		AscTest.MoveCursorToParagraph(p, true);
		AscTest.MoveCursorRight(false, false, 64);
		PluginsApi.pluginMethod_ReplaceCurrentSentence("The five boxing wizards jump quickly.", "entirely");
		assert.strictEqual(AscTest.GetParagraphText(p), "The quick brown fox jumps over the lazy dog. The five boxing wizards jump quickly. Eat more of those fresh french loafs and drink a tea!", "Replace sentence on itself and check all text");
		
		
	})
	
	
});
