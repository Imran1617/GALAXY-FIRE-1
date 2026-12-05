CREATE OR REPLACE FUNCTION public.gf1_get_match_state(p_match_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_match public.battle_matches%rowtype;
  v_result jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT m.* INTO v_match
  FROM public.battle_matches m
  JOIN public.battle_match_players mp ON mp.match_id = m.id
  WHERE m.id = p_match_id AND mp.user_id = v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match membership required';
  END IF;

  SELECT jsonb_build_object(
    'match', jsonb_build_object(
      'id', v_match.id,
      'mode', v_match.mode,
      'map_key', v_match.map_key,
      'status', v_match.status,
      'round_number', v_match.round_number,
      'team1_round_wins', v_match.team1_round_wins,
      'team2_round_wins', v_match.team2_round_wins
    ),
    'players', COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'user_id', mp.user_id,
          'team_number', mp.team_number,
          'placement', mp.placement,
          'eliminations', mp.eliminations,
          'x', COALESCE(r.pos_x, 0),
          'z', COALESCE(r.pos_z, 0),
          'health', COALESCE(r.health, 100),
          'shield', COALESCE(r.shield, 0),
          'eliminated_at', r.eliminated_at
        ) ORDER BY mp.joined_at, mp.user_id
      ), '[]'::jsonb
    )
  ) INTO v_result
  FROM public.battle_match_players mp
  LEFT JOIN public.battle_player_runtime r
    ON r.match_id = mp.match_id AND r.user_id = mp.user_id
  WHERE mp.match_id = p_match_id;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.gf1_get_match_state(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gf1_get_match_state(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.gf1_get_match_state(uuid) TO authenticated;